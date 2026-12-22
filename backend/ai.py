"""Интеграция с бесплатным Hugging Face Inference API.

Три задачи:
1. Валидация фото: на фото должно быть животное, а не человек/еда/скриншот —
   CLIP zero-shot классификация (openai/clip-vit-base-patch32).
2. Определение вида и породы для автозаполнения формы — CLIP + ViT ImageNet
   (google/vit-base-patch16-224).
3. Эмбеддинги фото для поиска «возможно, нашёлся ваш питомец» —
   sentence-transformers/clip-ViT-B-32 (косинусная близость изображений).

Все функции деградируют в no-op, если HF_TOKEN не задан или API недоступен:
форма объявления продолжает работать как раньше.
"""

import base64
import logging
import os

import requests

logger = logging.getLogger(__name__)

HF_API_URL = "https://api-inference.huggingface.co/models"
CLIP_ZERO_SHOT = "openai/clip-vit-base-patch32"
VIT_BREED = "google/vit-base-patch16-224"
CLIP_EMBEDDING = "sentence-transformers/clip-ViT-B-32"

EMBEDDING_DIM = 512
# Минимальная уверенность CLIP, чтобы считать, что на фото животное.
MIN_ANIMAL_SCORE = 0.30


class AIUnavailable(Exception):
    """Hugging Face API недоступен (нет токена, сеть, модель грузится)."""


def hf_enabled() -> bool:
    """Фича активна только при наличии токена HF_TOKEN (graceful off)."""
    return bool(os.getenv("HF_TOKEN"))


def _hf_post(model: str, payload: dict, timeout: int = 30):
    token = os.getenv("HF_TOKEN")
    if not token:
        raise AIUnavailable("HF_TOKEN is not set")
    try:
        response = requests.post(
            f"{HF_API_URL}/{model}",
            json=payload,
            headers={"Authorization": f"Bearer {token}"},
            timeout=timeout,
        )
    except requests.RequestException as exc:
        raise AIUnavailable(f"HF network error: {exc}") from exc
    if response.status_code == 503:
        # Модель «просыпается» — при следующем запросе обычно отвечает.
        raise AIUnavailable("HF model is loading (503)")
    if response.status_code != 200:
        raise AIUnavailable(f"HF HTTP {response.status_code}")
    return response.json()


# Кандидаты CLIP: ключ вида -> текстовая подпись (CLIP лучше понимает EN).
SPECIES_CANDIDATES: dict[str, str] = {
    "cat": "a photo of a cat",
    "dog": "a photo of a dog",
    "bird": "a photo of a bird",
    "parrot": "a photo of a parrot",
    "pigeon": "a photo of a pigeon",
    "rabbit": "a photo of a rabbit",
    "hare": "a photo of a wild hare",
    "hamster": "a photo of a hamster",
    "guinea_pig": "a photo of a guinea pig",
    "chinchilla": "a photo of a chinchilla",
    "ferret": "a photo of a ferret",
    "turtle": "a photo of a turtle",
    "snake": "a photo of a snake",
    "squirrel": "a photo of a squirrel",
    "hedgehog": "a photo of a hedgehog",
    "fox": "a photo of a fox",
    "horse": "a photo of a horse",
    "cow": "a photo of a cow",
    "sheep": "a photo of a sheep",
    "goat": "a photo of a goat",
    "pig": "a photo of a pig",
}

# «Мусорные» подписи: если побеждает одна из них — животного на фото нет.
JUNK_CANDIDATES = [
    "a photo of a person",
    "pornographic photo of a person",
    "a plate of food",
    "a car",
    "a building",
    "a screenshot of text",
    "a landscape without animals",
]

# Перевод популярных пород ImageNet на русский (остальные — как есть, EN).
BREED_RU: dict[str, str] = {
    "tabby": "полосатая кошка",
    "tiger cat": "полосатая кошка",
    "Persian cat": "персидская кошка",
    "Siamese cat, Siamese": "сиамская кошка",
    "Egyptian cat": "египетский мау",
    "golden retriever": "золотистый ретривер",
    "Labrador retriever": "лабрадор",
    "German shepherd, German shepherd dog": "немецкая овчарка",
    "Siberian husky": "хаски",
    "chow, chow chow": "чау-чау",
    "pug": "мопс",
    "Chihuahua": "чихуахуа",
    "Pomeranian": "померанский шпиц",
    "toy poodle": "карликовый пудель",
    "standard poodle": "пудель",
    "Yorkshire terrier": "йоркширский терьер",
    "Maltese dog, Maltese terrier, Maltese": "мальтийская болонка",
    "dalmatian": "далматин",
    "beagle": "бигль",
    "boxer": "боксёр",
    "Rottweiler": "ротвейлер",
    "Doberman, Doberman pinscher": "доберман",
    "dachshund, dachsie": "такса",
    "standard schnauzer": "шнауцер",
    "Border collie": "бордер-колли",
    "Samoyed, Samoyede": "самоед",
    "malamute, malemute, Alaskan malamute": "маламут",
    "Akita, Akita inu": "акита-ину",
    "Shiba, shiba inu": "сиба-ину",
    "Pembroke, Pembroke Welsh corgi": "вельш-корги пемброк",
    "Great Dane": "немецкий дог",
    "Saint Bernard, St Bernard": "сенбернар",
    "Newfoundland, Newfoundland dog": "ньюфаундленд",
    "French bulldog": "французский бульдог",
    "English bulldog": "английский бульдог",
    "cocker spaniel, English cocker spaniel": "кокер-спаниель",
    "greyhound": "грейхаунд",
    "whippet": "уиппет",
    "bloodhound": "гончая",
    "German shorthaired pointer": "курцхаар",
    "American black bear": "чёрный медведь",
}


def analyze_photo(image_bytes: bytes) -> dict:
    """
    Анализ фото: есть ли животное, вид и порода.
    Возвращает {"animal": bool, "species": key|None, "species_label": str|None,
                "breed": str|None, "breed_raw": str|None, "confidence": float}.
    Бросает AIUnavailable, если сервис недоступен.
    """
    encoded = base64.b64encode(image_bytes).decode()

    labels = list(SPECIES_CANDIDATES.values()) + JUNK_CANDIDATES
    result = _hf_post(
        CLIP_ZERO_SHOT,
        {"inputs": encoded, "parameters": {"candidate_labels": labels}},
    )

    scores: dict[str, float] = {}
    for item in result:
        if isinstance(item, dict) and "label" in item:
            scores[str(item["label"])] = float(item.get("score", 0.0))

    label_to_key = {v: k for k, v in SPECIES_CANDIDATES.items()}
    best_species_label, best_species_score = None, 0.0
    for label, score in scores.items():
        if label in label_to_key and score > best_species_score:
            best_species_label, best_species_score = label, score
    best_junk_score = max((scores.get(l, 0.0) for l in JUNK_CANDIDATES), default=0.0)

    animal = best_species_label is not None and (
        best_species_score >= MIN_ANIMAL_SCORE or best_species_score >= best_junk_score
    )
    if not animal or best_species_label is None:
        return {
            "animal": False,
            "species": None,
            "species_label": None,
            "breed": None,
            "breed_raw": None,
            "confidence": round(best_junk_score, 3),
        }

    species_key = label_to_key[best_species_label]

    # Порода: уточняем через ImageNet-классификатор для кошек/собак/птиц.
    breed_raw = None
    if species_key in ("cat", "dog", "bird"):
        try:
            vit = _hf_post(VIT_BREED, {"inputs": encoded})
            if isinstance(vit, list) and vit and isinstance(vit[0], dict):
                top = max(vit, key=lambda x: float(x.get("score", 0.0)))
                breed_raw = str(top.get("label"))
        except AIUnavailable:
            breed_raw = None  # порода необязательна — вид уже определён

    breed = BREED_RU.get(breed_raw, breed_raw) if breed_raw else None
    return {
        "animal": True,
        "species": species_key,
        "species_label": species_key,  # фронт локализует через speciesLabel()
        "breed": breed,
        "breed_raw": breed_raw,
        "confidence": round(best_species_score, 3),
    }


def photo_embedding(image_bytes: bytes) -> list[float] | None:
    """Эмбеддинг фото (512 чисел) для сравнения изображений между собой."""
    encoded = base64.b64encode(image_bytes).decode()
    result = _hf_post(CLIP_EMBEDDING, {"inputs": encoded})
    vector: list[float] | None = None
    if isinstance(result, dict) and "embeddings" in result:
        result = result["embeddings"]
    if isinstance(result, list):
        flat = result
        while flat and isinstance(flat[0], (list, tuple)):
            flat = flat[0]  # разворачиваем вложенность [1, 512]
        if flat and all(isinstance(v, (int, float)) for v in flat):
            vector = [float(v) for v in flat]
    if vector is None or len(vector) != EMBEDDING_DIM:
        logger.warning("HF вернул эмбеддинг неожиданной формы")
        return None
    return vector


def cosine_similarity(a: list[float], b: list[float]) -> float:
    dot = sum(x * y for x, y in zip(a, b))
    norm_a = sum(x * x for x in a) ** 0.5
    norm_b = sum(y * y for y in b) ** 0.5
    if not norm_a or not norm_b:
        return 0.0
    return dot / (norm_a * norm_b)
