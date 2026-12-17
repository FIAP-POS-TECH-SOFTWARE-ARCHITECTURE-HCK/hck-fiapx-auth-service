import { chaveTentativaLogin } from "./limite-login.guard";

const req = (remoto: string, corpo: object, xff?: string) => ({
	socket: { remoteAddress: remoto },
	ip: remoto,
	headers: xff ? { "x-forwarded-for": xff } : {},
	body: corpo,
});

describe("chaveTentativaLogin", () => {
	it("usa ip + e-mail normalizado", () => {
		expect(chaveTentativaLogin(req("203.0.113.7", { email: " Maria@Exemplo.com " }))).toBe("203.0.113.7|maria@exemplo.com");
	});

	it.each(["10.0.3.4", "172.20.0.5", "192.168.1.2", "127.0.0.1", "::1", "::ffff:10.0.3.4", "fd00::1"])(
		"conexão vinda da rede do cluster (%s) → usa o primeiro IP do X-Forwarded-For",
		(remoto) => {
			expect(chaveTentativaLogin(req(remoto, { email: "maria@exemplo.com" }, "198.51.100.9, 10.0.0.1"))).toBe(
				"198.51.100.9|maria@exemplo.com",
			);
		},
	);

	it("conexão de IP público ignora o X-Forwarded-For (não dá para forjar a chave)", () => {
		expect(chaveTentativaLogin(req("203.0.113.7", { email: "maria@exemplo.com" }, "198.51.100.9"))).toBe(
			"203.0.113.7|maria@exemplo.com",
		);
	});

	it("sem e-mail no corpo (ou não string) a chave fica só com o ip", () => {
		expect(chaveTentativaLogin(req("203.0.113.7", {}))).toBe("203.0.113.7|");
		expect(chaveTentativaLogin(req("203.0.113.7", { email: 42 }))).toBe("203.0.113.7|");
	});
});
