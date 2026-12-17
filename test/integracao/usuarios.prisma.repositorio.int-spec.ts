import { StartedPostgreSqlContainer } from "@testcontainers/postgresql";
import { randomUUID } from "node:crypto";
import { PrismaService } from "../../src/common/prisma/prisma.service";
import { criarEnvelope } from "../../src/modules/mensageria/envelope";
import { Usuario } from "../../src/modules/usuarios/domain/usuario";
import { EmailJaCadastrado, UsuarioNaoEncontrado } from "../../src/modules/usuarios/domain/erros";
import { UsuariosPrismaRepositorio } from "../../src/modules/usuarios/infrastructure/usuarios.prisma.repositorio";
import { iniciarPostgres } from "../helpers/postgres";
import { aplicarMigrations } from "../helpers/prisma";

describe("UsuariosPrismaRepositorio (Postgres)", () => {
	let container: StartedPostgreSqlContainer;
	let prisma: PrismaService;
	let repositorio: UsuariosPrismaRepositorio;

	const novoUsuario = (email: string): Usuario => Usuario.novo({ nome: "Maria Silva", email, senhaHash: "$argon2id$hash-falso" });

	beforeAll(async () => {
		container = await iniciarPostgres("fiapx_auth_teste");
		aplicarMigrations();
		prisma = new PrismaService();
		await prisma.$connect();
		repositorio = new UsuariosPrismaRepositorio(prisma);
	});

	afterAll(async () => {
		await prisma?.$disconnect();
		await container?.stop();
	});

	it("cria e busca o usuário por e-mail e por id", async () => {
		const criado = await repositorio.criar(novoUsuario("maria@exemplo.com"));

		const porEmail = await repositorio.buscarPorEmail("maria@exemplo.com");
		const porId = await repositorio.buscarPorId(criado.id);

		expect(porEmail).toEqual(criado);
		expect(porId).toEqual(criado);
		expect(criado.senhaHash).toBe("$argon2id$hash-falso");
	});

	it("devolve null para e-mail e id inexistentes", async () => {
		expect(await repositorio.buscarPorEmail("ninguem@exemplo.com")).toBeNull();
		expect(await repositorio.buscarPorId(randomUUID())).toBeNull();
	});

	it("lança EmailJaCadastrado para e-mail duplicado", async () => {
		await repositorio.criar(novoUsuario("duplicado@exemplo.com"));

		await expect(repositorio.criar(novoUsuario("duplicado@exemplo.com"))).rejects.toBeInstanceOf(EmailJaCadastrado);
	});

	it("excluir apaga o usuário e grava UsuarioExcluido no outbox na mesma transação", async () => {
		const usuario = await repositorio.criar(novoUsuario("excluir@exemplo.com"));
		const evento = criarEnvelope("UsuarioExcluido", { usuarioId: usuario.id }, "auth", "correlacao-teste");

		await repositorio.excluir(usuario.id, evento);

		expect(await repositorio.buscarPorId(usuario.id)).toBeNull();
		const linhas = await prisma.outboxEvento.findMany({ where: { eventoId: evento.eventoId } });
		expect(linhas).toHaveLength(1);
		expect(linhas[0]).toMatchObject({ tipo: "UsuarioExcluido", publicadoEm: null, corpo: evento });
	});

	it("excluir usuário inexistente não grava evento no outbox", async () => {
		const evento = criarEnvelope("UsuarioExcluido", { usuarioId: randomUUID() }, "auth", "correlacao-teste");

		await expect(repositorio.excluir(evento.payload.usuarioId, evento)).rejects.toBeInstanceOf(UsuarioNaoEncontrado);

		expect(await prisma.outboxEvento.count({ where: { eventoId: evento.eventoId } })).toBe(0);
	});
});
