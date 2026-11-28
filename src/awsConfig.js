import { Amplify } from 'aws-amplify';
import 'aws-amplify/auth/enable-oauth-listener';

export function configureAws() {
  const required = [
    'VITE_COGNITO_USER_POOL_ID',
    'VITE_COGNITO_USER_POOL_CLIENT_ID',
    'VITE_COGNITO_IDENTITY_POOL_ID',
    'VITE_COGNITO_DOMAIN',
    'VITE_REDIRECT_SIGN_IN',
    'VITE_REDIRECT_SIGN_OUT',
  ];

  const missing = required.filter((key) => !import.meta.env[key]);
  if (missing.length > 0) {
    console.error('Missing .env variables:', missing);
  }

  const rawDomain = import.meta.env.VITE_COGNITO_DOMAIN || '';
  const cleanDomain = rawDomain.replace(/^https?:\/\//, '').replace(/\/$/, '');

  Amplify.configure({
    Auth: {
      Cognito: {
        userPoolId: import.meta.env.VITE_COGNITO_USER_POOL_ID,
        userPoolClientId: import.meta.env.VITE_COGNITO_USER_POOL_CLIENT_ID,
        identityPoolId: import.meta.env.VITE_COGNITO_IDENTITY_POOL_ID,
        loginWith: {
          oauth: {
            domain: cleanDomain,
            scopes: ['openid', 'email', 'profile'],
            redirectSignIn: [import.meta.env.VITE_REDIRECT_SIGN_IN],
            redirectSignOut: [import.meta.env.VITE_REDIRECT_SIGN_OUT],
            responseType: 'code',
          },
        },
      },
    },
  });
}