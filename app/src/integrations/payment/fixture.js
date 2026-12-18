import { randomToken } from '../../lib/crypto.js';

export function createFixturePaymentProvider(config) {
  if (config.production || !config.allowFixturePayments) {
    throw new Error('Le fournisseur de paiement de démonstration est désactivé.');
  }
  return {
    name: 'fixture',
    demo: true,
    async createCheckout({ order }) {
      const providerRef = `fix_${randomToken(18)}`;
      return {
        providerRef,
        redirectUrl: `/demo-paiement/${providerRef}?t=${encodeURIComponent(order.rawToken || '')}`,
      };
    },
    async refund({ order }) {
      return { providerRef: `fixrf_${randomToken(12)}`, status: 'succeeded', demo: true };
    },
  };
}
