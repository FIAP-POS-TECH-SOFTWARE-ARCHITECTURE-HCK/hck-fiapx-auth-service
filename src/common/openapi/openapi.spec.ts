import { Test } from "@nestjs/testing";
import request from "supertest";
import { MetricsController } from "../metrics/metrics.controller";
import { HealthController } from "../../modules/health/health.controller";
import { criarAppAuth } from "../../../test/helpers/app-auth";
import { criarDocumentoOpenApi } from "./openapi";

describe("OpenAPI do auth-service", () => {
	afterEach(() => {
		delete process.env.SWAGGER_HABILITADO;
	});

	it("documenta as rotas de /api/auth, com Bearer só nas de /me", async () => {
		const { app } = await criarAppAuth();
		const doc = criarDocumentoOpenApi(app);
		await app.close();

		const metodos = Object.fromEntries(Object.entries(doc.paths).map(([caminho, item]) => [caminho, Object.keys(item).sort()]));
		expect(metodos).toEqual({
			"/api/auth/cadastro": ["post"],
			"/api/auth/login": ["post"],
			"/api/auth/me": ["delete", "get"],
			"/api/auth/.well-known/jwks.json": ["get"],
			"/api/auth/.well-known/openid-configuration": ["get"],
		});
		expect(doc.paths["/api/auth/me"].get?.security).toEqual([{ bearer: [] }]);
		expect(doc.paths["/api/auth/login"].post?.security).toBeUndefined();
		expect(doc.paths["/api/auth/login"].post?.responses).toHaveProperty("429");
		expect(doc.components?.schemas).toHaveProperty("CadastroDto");
	});

	it("deixa /health e /metrics (rotas internas) fora do documento", async () => {
		const modulo = await Test.createTestingModule({ controllers: [HealthController, MetricsController] }).compile();
		const app = modulo.createNestApplication({ logger: false });
		const doc = criarDocumentoOpenApi(app);
		await app.close();
		expect(doc.paths).toEqual({});
	});

	it("serve a Swagger UI em /api/auth/docs só com SWAGGER_HABILITADO=true", async () => {
		process.env.SWAGGER_HABILITADO = "true";
		const ligado = await criarAppAuth();
		const json = await request(ligado.app.getHttpServer()).get("/api/auth/docs/json");
		const pagina = await request(ligado.app.getHttpServer()).get("/api/auth/docs");
		await ligado.app.close();
		expect(json.status).toBe(200);
		expect(Object.keys(json.body.paths)).toContain("/api/auth/login");
		expect(pagina.status).toBe(200);
		expect(pagina.text).toContain("swagger-ui");

		delete process.env.SWAGGER_HABILITADO;
		const desligado = await criarAppAuth();
		const semDocs = await request(desligado.app.getHttpServer()).get("/api/auth/docs/json");
		await desligado.app.close();
		expect(semDocs.status).toBe(404);
	});
});
