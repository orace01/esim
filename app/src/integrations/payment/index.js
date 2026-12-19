import { createFixturePaymentProvider } from './fixture.js';
import { createStripePaymentProvider, verifyStripeSignature } from './stripe.js';
import { createMepayePaymentProvider } from './mepaye.js';

export { verifyStripeSignature };

export function createPaymentProvider(config) {
  switch (config.paymentProvider) {
    case 'fixture': return createFixturePaymentProvider(config);
    case 'stripe': return createStripePaymentProvider(config);
    case 'mepaye': return createMepayePaymentProvider(config);
    default: throw new Error(`Fournisseur de paiement inconnu : ${config.paymentProvider}`);
  }
}
