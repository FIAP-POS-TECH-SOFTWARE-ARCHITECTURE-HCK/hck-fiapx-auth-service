import { INestApplication } from "@nestjs/common";
import { defineFeature, loadFeature } from "jest-cucumber";
import { join } from "node:path";
import request from "supertest";
import { validarEnvelope } from "../../../src/modules/mensageria/validador-contratos";
import { criarAppAuth } from "../../helpers/app-auth";
import { UsuariosEmMemoriaRepositorio } from "../../helpers/usuarios-em-memoria.repositorio";

const funcionalidade = loadFeature(join(__dirname, "..", "features", "conta.feature"));

defineFeature(funcionalidade, (cenario) => {
	let app: INestApplication;
	let repositorio: UsuariosEmMemoriaRepositorio;
	let token: string;
	let usuarioId: string;

	beforeEach(async () => {
		({ app, repositorio } = await criarAppAuth());
	});

	afterEach(async () => {
		await app.close();
	});

	const http = () => request(app.getHttpServer());

	async function cadastrar(nome: string, email: string, senha: string): Promise<void> {
		const resposta = await http().post("/api/auth/cadastro").send({ nome, email, senha });
		expect(resposta.status).toBe(201);
		usuarioId = resposta.body.id;
	}

	async function entrar(email: string, senha: string): Promise<void> {
		const resposta = await http().post("/api/auth/login").send({ email, senha });
		expect(resposta.status).toBe(200);
		token = resposta.body.accessToken;
	}

	cenario("Cadastro e login", ({ given, when, and, then }) => {
		given(/^que não existe conta com o e-mail "(.*)"$/, async (email: string) => {
			expect(await repositorio.buscarPorEmail(email)).toBeNull();
		});

		when(/^me cadastro como "(.*)" com o e-mail "(.*)" e a senha "(.*)"$/, cadastrar);

		and(/^entro com o e-mail "(.*)" e a senha "(.*)"$/, entrar);

		then(/^meus dados mostram o nome "(.*)" e o e-mail "(.*)"$/, async (nome: string, email: string) => {
			const resposta = await http().get("/api/auth/me").set("Authorization", `Bearer ${token}`);
			expect(resposta.status).toBe(200);
			expect(resposta.body).toMatchObject({ id: usuarioId, nome, email });
		});
	});

	cenario("Exclusão de conta", ({ given, when, then, and }) => {
		given("que tenho uma conta e estou autenticado", async () => {
			await cadastrar("Maria Silva", "maria@exemplo.com", "segredo123");
			await entrar("maria@exemplo.com", "segredo123");
		});

		when("excluo minha conta", async () => {
			await http().delete("/api/auth/me").set("Authorization", `Bearer ${token}`).expect(204);
		});

		then("minha conta não existe mais", async () => {
			const resposta = await http().get("/api/auth/me").set("Authorization", `Bearer ${token}`);
			expect(resposta.status).toBe(404);
			expect(resposta.body.codigo).toBe("USUARIO_NAO_ENCONTRADO");
		});

		and("o evento UsuarioExcluido com o meu id fica registrado para publicação", () => {
			expect(repositorio.outbox).toHaveLength(1);
			expect(repositorio.outbox[0]).toMatchObject({ tipo: "UsuarioExcluido", origem: "auth", payload: { usuarioId } });
			expect(validarEnvelope(repositorio.outbox[0]).valido).toBe(true);
		});
	});
});
