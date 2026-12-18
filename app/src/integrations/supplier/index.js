import { createAiraloSupplier } from './airalo.js';
import { createFixtureSupplier, SupplierError } from './fixture.js';

export { SupplierError };

export function createSupplier(config, options = {}) {
  switch (config.supplierProvider) {
    case 'fixture': return createFixtureSupplier(config);
    case 'airalo': return createAiraloSupplier(config, options);
    default: throw new Error(`Fournisseur eSIM inconnu : ${config.supplierProvider}`);
  }
}
