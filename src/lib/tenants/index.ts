import type { TenantConfig } from "./types";
import { platypusPlumbing } from "./platypus-plumbing";

/**
 * Tenant registry. In production you'd resolve the active tenant by incoming
 * domain/subdomain (e.g. platypusplumbing.com.au -> platypus-plumbing) and
 * load config from a database. For the prototype it's an in-memory map keyed
 * by TENANT_ID.
 */
const TENANTS: Record<string, TenantConfig> = {
  [platypusPlumbing.id]: platypusPlumbing,
};

export function getTenant(id?: string): TenantConfig {
  const key = id ?? process.env.TENANT_ID ?? platypusPlumbing.id;
  return TENANTS[key] ?? platypusPlumbing;
}

export function getActiveTenant(): TenantConfig {
  return getTenant(process.env.TENANT_ID);
}

export type { TenantConfig } from "./types";
