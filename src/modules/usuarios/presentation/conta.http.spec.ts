import { INestApplication } from "@nestjs/common";
import request from "supertest";
import { criarAppAuth } from "../../../../test/helpers/app-auth";
import { UsuariosEmMemoriaRepositorio } from "../../../../test/helpers/usuarios-em-memoria.repositorio";
import { validarEnvelope } from "../../mensageria/validador-contratos";

describe("GET e DELETE /api/auth/me (HTTP)", () => {
	let app: INestApplication;
	let repositorio: UsuariosEmMemoriaRepositorio;
	let token: string;
	let usuarioId: string;

	beforeEach(async () => {
		({ app, repositorio } = await criarAppAuth());
		const cadastro = await request(app.getHttpServer())
			.post("/api/auth/cadastro")
			.send({ nome: "Maria Silva", email: "maria@exemplo.com", senha: "segredo123" });
		usuarioId = cadastro.body.id;
		token = (await request(app.getHttpServer()).post("/api/auth/login").send({ email: "maria@exemplo.com", senha: "segredo123" })).body
			.accessToken;
	});

	afterEach(async () => {
		await app.close();
	});

	const me = (metodo: "get" | "delete", bearer?: string, correlacao?: string) => {
		const req = request(app.getHttpServer())[metodo]("/api/auth/me");
		if (bearer) req.set("Authorization", `Bearer ${bearer}`);
		if (correlacao) req.set("x-correlation-id", correlacao);
		return req;
	};

	it("GET com token → { id, nome, email, criadoEm }", async () => {
		const resposta = await me("get", token);

		expect(resposta.status).toBe(200);
		expect(resposta.body).toEqual({ id: usuarioId, nome: "Maria Silva", email: "maria@exemplo.com", criadoEm: expect.any(String) });
	});

	it.each(["get", "delete"] as const)("%s sem token → 401 NAO_AUTENTICADO", async (metodo) => {
		const resposta = await me(metodo);

		expect(resposta.status).toBe(401);
		expect(resposta.body.codigo).toBe("NAO_AUTENTICADO");
	});

	it("DELETE → 204, o usuário some e o outbox tem UsuarioExcluido válido no contrato", async () => {
		const resposta = await me("delete", token, "corr-exclusao-1");

		expect(resposta.status).toBe(204);
		expect(await repositorio.buscarPorId(usuarioId)).toBeNull();
		expect(repositorio.outbox).toHaveLength(1);
		const [evento] = repositorio.outbox;
		expect(evento).toMatchObject({ tipo: "UsuarioExcluido", origem: "auth", correlacaoId: "corr-exclusao-1", payload: { usuarioId } });
		expect(validarEnvelope(evento)).toEqual({ valido: true, erros: [] });
	});

	it("depois da exclusão o mesmo token ainda é válido, mas GET e DELETE dão 404 USUARIO_NAO_ENCONTRADO", async () => {
		await me("delete", token).expect(204);

		for (const metodo of ["get", "delete"] as const) {
			const resposta = await me(metodo, token);
			expect(resposta.status).toBe(404);
			expect(resposta.body.codigo).toBe("USUARIO_NAO_ENCONTRADO");
		}
		expect(repositorio.outbox).toHaveLength(1);
	});

	it("e o login com a conta excluída dá 401", async () => {
		await me("delete", token).expect(204);

		const login = await request(app.getHttpServer()).post("/api/auth/login").send({ email: "maria@exemplo.com", senha: "segredo123" });

		expect(login.status).toBe(401);
	});
});
