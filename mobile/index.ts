import React from 'react';
import { registerRootComponent } from 'expo';

import App from './App';
import ErrorBoundary from './src/ErrorBoundary';

function Root(): React.JSX.Element {
  return React.createElement(
    ErrorBoundary,
    null,
    React.createElement(App, null),
  );
}

registerRootComponent(Root);
