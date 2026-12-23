import { Injectable } from "@nestjs/common";
import { ThrottlerGuard } from "@nestjs/throttler";
import { BlockList, isIPv4 } from "node:net";
import { ErroDominio } from "../../../common/errors/erro-dominio";

export const LIMITE_LOGIN = { name: "login", ttl: 60_000, limit: 5 };

// Faixas privadas e de loopback (RFC 1918, RFC 4193): só nelas o X-Forwarded-For é aceito, porque é por onde o
// ingress chega. Não são endereços de serviço fixos no código.
const redeInterna = new BlockList();
redeInterna.addSubnet("10.0.0.0", 8, "ipv4"); // NOSONAR: faixa privada de propósito (ver acima)
redeInterna.addSubnet("172.16.0.0", 12, "ipv4"); // NOSONAR: faixa privada de propósito (ver acima)
redeInterna.addSubnet("192.168.0.0", 16, "ipv4"); // NOSONAR: faixa privada de propósito (ver acima)
redeInterna.addSubnet("127.0.0.0", 8, "ipv4");
redeInterna.addAddress("::1", "ipv6");
redeInterna.addSubnet("fc00::", 7, "ipv6"); // NOSONAR: faixa privada de propósito (ver acima)

type RequisicaoLogin = {
	socket?: { remoteAddress?: string };
	ip?: string;
	headers: Record<string, string | string[] | undefined>;
	body?: { email?: unknown };
};

const semPrefixoIpv4 = (ip: string): string => ip.replace(/^::ffff:/i, "");

function ehRedeInterna(ip: string): boolean {
	const limpo = semPrefixoIpv4(ip);
	return isIPv4(limpo) ? redeInterna.check(limpo, "ipv4") : redeInterna.check(limpo, "ipv6");
}

/**
 * IP do cliente: o da conexão, ou o primeiro do X-Forwarded-For quando a conexão vem da rede do cluster
 * (ingress, BFF do Nuxt). De fora, o cabeçalho é ignorado para não deixar o cliente escolher a própria chave.
 */
function ipCliente(req: RequisicaoLogin): string {
	const remoto = req.socket?.remoteAddress ?? req.ip ?? "";
	const encaminhado = req.headers["x-forwarded-for"];
	const primeiro = (Array.isArray(encaminhado) ? encaminhado[0] : encaminhado)?.split(",")[0]?.trim();
	return primeiro && ehRedeInterna(remoto) ? semPrefixoIpv4(primeiro) : semPrefixoIpv4(remoto);
}

/** Chave do limite de login: ip + e-mail normalizado. */
export function chaveTentativaLogin(req: RequisicaoLogin): string {
	const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
	return `${ipCliente(req)}|${email}`;
}

/** 5 tentativas de login por minuto por ip + e-mail; a 6ª dá 429 MUITAS_TENTATIVAS, mesmo com a senha certa. */
@Injectable()
export class LimiteLoginGuard extends ThrottlerGuard {
	protected override getTracker(req: Record<string, unknown>): Promise<string> {
		return Promise.resolve(chaveTentativaLogin(req as RequisicaoLogin));
	}

	protected override throwThrottlingException(): Promise<void> {
		return Promise.reject(new ErroDominio("MUITAS_TENTATIVAS", "Muitas tentativas de login. Tente de novo em 1 minuto", 429));
	}
}
