export function createMepayePaymentProvider() {
  const blocked = () => {
    const error = new Error('Mepaye n’est pas activé : la documentation officielle de production (endpoints, authentification, signature des webhooks) n’est pas disponible dans le dépôt.');
    error.code = 'PAYMENT_PROVIDER_BLOCKED';
    return error;
  };
  return {
    name: 'mepaye',
    demo: false,
    async createCheckout() { throw blocked(); },
    async refund() { throw blocked(); },
  };
}
