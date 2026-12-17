import { createHash, createPrivateKey, createPublicKey, type KeyObject } from "node:crypto";
import type { JWK } from "jose";

export const CHAVES_JWT = Symbol("ChavesJwt");

export type JwkPublico = JWK & { kty: "RSA"; n: string; e: string; kid: string; use: "sig"; alg: "RS256" };
export type ChavesJwt = { privada: KeyObject; jwkPublico: JwkPublico };

const MENSAGEM_ERRO = "JWT_PRIVATE_KEY ausente ou inválida";
const TAMANHO_MINIMO_BITS = 2048;

/** kid = thumbprint SHA-256 (RFC 7638) do JWK público em base64url, 16 primeiros caracteres (contrato §7). */
const calcularKid = (n: string, e: string): string =>
	createHash("sha256")
		.update(JSON.stringify({ e, kty: "RSA", n }))
		.digest("base64url")
		.slice(0, 16);

/**
 * Lê a chave privada RSA (PEM) e deriva o JWK público. Lança se a chave faltar ou não servir para RS256:
 * o serviço não sobe sem conseguir assinar tokens.
 */
export function carregarChaves(pem: string | undefined): ChavesJwt {
	let privada: KeyObject;
	try {
		privada = createPrivateKey(pem ?? "");
	} catch {
		throw new Error(MENSAGEM_ERRO);
	}
	const bits = privada.asymmetricKeyDetails?.modulusLength ?? 0;
	if (privada.asymmetricKeyType !== "rsa" || bits < TAMANHO_MINIMO_BITS) throw new Error(MENSAGEM_ERRO);

	const { n, e } = createPublicKey(privada).export({ format: "jwk" }) as { n: string; e: string };
	return { privada, jwkPublico: { kty: "RSA", n, e, kid: calcularKid(n, e), use: "sig", alg: "RS256" } };
}
