import { SNSClient } from "@aws-sdk/client-sns";
import { StartedPostgreSqlContainer } from "@testcontainers/postgresql";
import { PrismaService } from "../../src/common/prisma/prisma.service";
import { RelayOutbox } from "../../src/modules/mensageria/relay-outbox";
import { SnsPublicador } from "../../src/modules/mensageria/sns-publicador";
import { ExcluirUsuarioUseCase } from "../../src/modules/usuarios/application/excluir-usuario.use-case";
import { Usuario } from "../../src/modules/usuarios/domain/usuario";
import { UsuariosPrismaRepositorio } from "../../src/modules/usuarios/infrastructure/usuarios.prisma.repositorio";
import { criarRecursosAws, receberUma, type RecursosAws } from "../helpers/aws-recursos";
import { configurarAmbienteAws, iniciarMiniStack, type MiniStackIniciado } from "../helpers/ministack";
import { iniciarPostgres } from "../helpers/postgres";
import { aplicarMigrations } from "../helpers/prisma";
import { ProxyTcp } from "../helpers/proxy-tcp";

/** Lê a fila por `ms` e devolve os corpos (as mensagens lidas são apagadas). */
async function lerFila(filaUrl: string, ms: number): Promise<{ eventoId: string; tipo: string; payload: { usuarioId: string } }[]> {
	const corpos = [];
	const limite = Date.now() + ms;
	while (Date.now() < limite) {
		const mensagem = await receberUma(filaUrl, Math.max(1_000, limite - Date.now()));
		if (mensagem) corpos.push(JSON.parse(mensagem.Body!));
	}
	return corpos;
}

describe("Outbox → SNS → fila do video (Postgres + MiniStack)", () => {
	let postgres: StartedPostgreSqlContainer;
	let ministack: MiniStackIniciado;
	let recursos: RecursosAws;
	let prisma: PrismaService;
	let proxy: ProxyTcp;
	let relay: RelayOutbox;
	let repositorio: UsuariosPrismaRepositorio;
	let excluir: ExcluirUsuarioUseCase;

	beforeAll(async () => {
		[postgres, ministack] = await Promise.all([iniciarPostgres("fiapx_auth_outbox"), iniciarMiniStack()]);
		configurarAmbienteAws(ministack.endpoint);
		recursos = await criarRecursosAws();
		aplicarMigrations();
		prisma = new PrismaService();
		await prisma.$connect();
		repositorio = new UsuariosPrismaRepositorio(prisma);
		excluir = new ExcluirUsuarioUseCase(repositorio);

		// O SNS do relay passa pelo proxy, que o teste derruba para simular o SNS fora do ar.
		proxy = new ProxyTcp(ministack.container.getHost(), ministack.container.getMappedPort(4566));
		await proxy.religar();
		const sns = new SNSClient({
			region: "us-east-1",
			endpoint: proxy.url,
			credentials: { accessKeyId: "test", secretAccessKey: "test" },
		});
		relay = new RelayOutbox(prisma, new SnsPublicador(sns, recursos.topicos.eventos));
		relay.onApplicationBootstrap();
	});

	afterAll(async () => {
		await relay?.onModuleDestroy();
		await proxy?.derrubar();
		await prisma?.$disconnect();
		await Promise.all([postgres?.stop(), ministack?.container.stop()]);
	});

	async function publicadoEmDe(usuarioId: string): Promise<Date | null> {
		const filtro = { corpo: { path: ["payload", "usuarioId"], equals: usuarioId } };
		for (let i = 0; i < 20; i++) {
			const { publicadoEm } = await prisma.outboxEvento.findFirstOrThrow({ where: filtro });
			if (publicadoEm) return publicadoEm;
			await new Promise((r) => setTimeout(r, 250));
		}
		return null;
	}

	const criarUsuario = (email: string) => repositorio.criar(Usuario.novo({ nome: "Maria", email, senhaHash: "h" }));

	it("excluir → em até 5 s chega UsuarioExcluido na fila do video-service", async () => {
		const usuario = await criarUsuario("publica@exemplo.com");

		await excluir.executar(usuario.id);
		const mensagem = await receberUma(recursos.filas.videoEventos, 5_000);

		expect(mensagem).toBeDefined();
		expect(JSON.parse(mensagem!.Body!)).toMatchObject({ tipo: "UsuarioExcluido", origem: "auth", payload: { usuarioId: usuario.id } });
		// A publicação acontece dentro da transação do relay: o commit de publicadoEm pode vir logo depois da entrega.
		expect(await publicadoEmDe(usuario.id)).toBeInstanceOf(Date);
	});

	it("com o SNS fora do ar o evento fica pendente e, quando volta, chega exatamente 1 vez com o mesmo eventoId", async () => {
		const usuario = await criarUsuario("fora-do-ar@exemplo.com");
		await proxy.derrubar();

		await excluir.executar(usuario.id);
		await new Promise((r) => setTimeout(r, 5_000));
		const pendente = await prisma.outboxEvento.findFirstOrThrow({
			where: { corpo: { path: ["payload", "usuarioId"], equals: usuario.id } },
		});
		expect(pendente.publicadoEm).toBeNull();
		expect(await receberUma(recursos.filas.videoEventos, 1_000)).toBeUndefined();

		await proxy.religar();
		const recebidos = await lerFila(recursos.filas.videoEventos, 10_000);

		expect(recebidos.filter((e) => e.eventoId === pendente.eventoId)).toHaveLength(1);
		expect(recebidos.map((e) => e.payload.usuarioId)).toEqual([usuario.id]);
		expect(await publicadoEmDe(usuario.id)).toBeInstanceOf(Date);
	});
});
