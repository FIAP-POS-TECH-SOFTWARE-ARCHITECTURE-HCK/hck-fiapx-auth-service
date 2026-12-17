import { HashSenhaArgon2 } from "./hash-senha.argon2";

describe("HashSenhaArgon2", () => {
	const hash = new HashSenhaArgon2();

	it("gera hash argon2id que não contém a senha", async () => {
		const gerado = await hash.gerar("segredo123");

		expect(gerado.startsWith("$argon2id$")).toBe(true);
		expect(gerado).not.toContain("segredo123");
	});

	it("verifica a senha certa e recusa a errada", async () => {
		const gerado = await hash.gerar("segredo123");

		expect(await hash.verificar(gerado, "segredo123")).toBe(true);
		expect(await hash.verificar(gerado, "segredo124")).toBe(false);
	});

	it("hash inválido não lança: só não confere", async () => {
		expect(await hash.verificar("lixo", "segredo123")).toBe(false);
	});
});
