export interface NewPetPayload {
  name?: string; // сделали опциональным, так как форма позволяет не заполнять
  species: string;
  street: string;
  comment?: string;
  latitude: number;
  longitude: number;
  contact_email?: string;
  contact_phone?: string;
  photo?: File | null;
  report_type?: 'lost' | 'found'; // <-- ДОБАВЛЕНО
}