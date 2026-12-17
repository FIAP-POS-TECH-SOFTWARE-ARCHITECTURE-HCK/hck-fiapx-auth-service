export const CONFIG_JWT = Symbol("ConfigJwt");
export const AUDIENCIA_JWT = "fiapx-api";
export const ISSUER_LOCAL = "http://localhost:3001/api/auth";

export type ConfigJwt = { issuer: string };

export const lerConfigJwt = (): ConfigJwt => ({ issuer: process.env.JWT_ISSUER || ISSUER_LOCAL });
