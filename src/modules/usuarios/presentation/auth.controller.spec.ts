import { INestApplication } from "@nestjs/common";
import request from "supertest";
import { criarAppAuth } from "../../../../test/helpers/app-auth";
import { UsuariosEmMemoriaRepositorio } from "../../../../test/helpers/usuarios-em-memoria.repositorio";

describe("AuthController — cadastro", () => {
	let app: INestApplication;
	let repositorio: UsuariosEmMemoriaRepositorio;

	beforeEach(async () => {
		({ app, repositorio } = await criarAppAuth());
	});

	afterEach(async () => {
		await app.close();
	});

	const cadastrar = (corpo: object) => request(app.getHttpServer()).post("/api/auth/cadastro").send(corpo);

	it("201 com { id, nome, email } normalizado e sem senhaHash", async () => {
		const resposta = await cadastrar({ nome: "Maria Silva", email: " Maria@Exemplo.com ", senha: "segredo123" });

		expect(resposta.status).toBe(201);
		expect(resposta.body).toEqual({ id: expect.any(String), nome: "Maria Silva", email: "maria@exemplo.com" });
	});

	it("409 EMAIL_JA_CADASTRADO ao repetir o e-mail com outra caixa", async () => {
		await cadastrar({ nome: "Maria Silva", email: "maria@exemplo.com", senha: "segredo123" });

		const resposta = await cadastrar({ nome: "Maria Silva", email: " Maria@Exemplo.com ", senha: "segredo123" });

		expect(resposta.status).toBe(409);
		expect(resposta.body).toMatchObject({ statusCode: 409, codigo: "EMAIL_JA_CADASTRADO" });
	});

	it.each([
		["senha de 7 caracteres", { nome: "Maria", email: "maria@exemplo.com", senha: "1234567" }],
		["senha de 73 caracteres", { nome: "Maria", email: "maria@exemplo.com", senha: "a".repeat(73) }],
		["nome de 1 caractere", { nome: "M", email: "maria@exemplo.com", senha: "segredo123" }],
		["nome de 101 caracteres", { nome: "M".repeat(101), email: "maria@exemplo.com", senha: "segredo123" }],
		["sem e-mail", { nome: "Maria", senha: "segredo123" }],
		["campo extra", { nome: "Maria", email: "maria@exemplo.com", senha: "segredo123", admin: true }],
	])("400 DADOS_INVALIDOS com %s", async (_caso, corpo) => {
		const resposta = await cadastrar(corpo);

		expect(resposta.status).toBe(400);
		expect(resposta.body.codigo).toBe("DADOS_INVALIDOS");
		expect(repositorio.usuarios.size).toBe(0);
	});

	it("400 EMAIL_INVALIDO com e-mail mal formado", async () => {
		const resposta = await cadastrar({ nome: "Maria", email: "maria@", senha: "segredo123" });

		expect(resposta.status).toBe(400);
		expect(resposta.body.codigo).toBe("EMAIL_INVALIDO");
	});

	it("a resposta de erro nunca devolve a senha", async () => {
		const resposta = await cadastrar({ nome: "M", email: "maria@exemplo.com", senha: "segredo-unico-123" });

		expect(JSON.stringify(resposta.body)).not.toContain("segredo-unico-123");
	});
});
