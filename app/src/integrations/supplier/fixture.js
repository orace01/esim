export class SupplierError extends Error {
  constructor(message, code = 'SUPPLIER_ERROR') {
    super(message);
    this.name = 'SupplierError';
    this.code = code;
  }
}

export function createFixtureSupplier(config) {
  if (config.production) throw new Error('Fournisseur eSIM de démonstration interdit en production.');
  return {
    name: 'fixture',
    demo: true,
    async findOrderByReference() {
      return null;
    },
    async orderPackage({ order, pkg }) {
      const lpa = `LPA:1$demo.treksim.invalid$DEMO-${order.reference}`;
      return {
        supplierOrderId: `demo-order-${order.id}`,
        supplierSimId: `demo-sim-${order.id}`,
        delivery: {
          provider: 'fixture',
          demo: true,
          iccid: `DEMO-${order.reference}`,
          lpa,
          qrPayload: lpa,
          smdpAddress: 'demo.treksim.invalid',
          matchingId: `DEMO-${order.reference}`,
          activationCode: `DEMO-${order.reference}`,
          manualInstructions: [
            'Ceci est une eSIM de DÉMONSTRATION : elle ne se connecte à aucun réseau et ne peut pas être installée.',
            `Forfait simulé : ${pkg.label} (${order.data_label}, ${order.validity_days} jours).`,
            'En production, les instructions et le QR code réels proviennent du fournisseur eSIM.',
          ].join('\n'),
          directAppleUrl: null,
          directAndroidUrl: null,
          note: 'Démonstration locale — aucun débit réel, aucune connectivité réelle.',
        },
      };
    },
  };
}
