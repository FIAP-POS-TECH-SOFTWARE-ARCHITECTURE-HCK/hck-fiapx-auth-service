import { Prisma } from "@prisma/client";
import type { PrismaService } from "../../../common/prisma/prisma.service";
import { criarEnvelope } from "../../mensageria/envelope";
import { EmailJaCadastrado, UsuarioNaoEncontrado } from "../domain/erros";
import { Usuario } from "../domain/usuario";
import { UsuariosPrismaRepositorio } from "./usuarios.prisma.repositorio";

// O comportamento com banco real está em test/integracao/usuarios.prisma.repositorio.int-spec.ts.
// Aqui só a tradução dos erros do Prisma para erros de domínio.
const erroConhecido = (code: string) => new Prisma.PrismaClientKnownRequestError("erro", { code, clientVersion: "6" });

function repositorioCom(falha: Error) {
	const prisma = {
		usuario: { create: jest.fn().mockRejectedValue(falha), delete: jest.fn() },
		outboxEvento: { create: jest.fn() },
		$transaction: jest.fn().mockRejectedValue(falha),
	};
	return new UsuariosPrismaRepositorio(prisma as unknown as PrismaService);
}

const usuario = Usuario.novo({ nome: "Maria", email: "maria@exemplo.com", senhaHash: "h" });
const evento = criarEnvelope("UsuarioExcluido", { usuarioId: usuario.id }, "auth", "c");

describe("UsuariosPrismaRepositorio — erros", () => {
	it("violação de unicidade (P2002) no criar vira EmailJaCadastrado", async () => {
		await expect(repositorioCom(erroConhecido("P2002")).criar(usuario)).rejects.toBeInstanceOf(EmailJaCadastrado);
	});

	it("registro inexistente (P2025) no excluir vira UsuarioNaoEncontrado", async () => {
		await expect(repositorioCom(erroConhecido("P2025")).excluir(usuario.id, evento)).rejects.toBeInstanceOf(UsuarioNaoEncontrado);
	});

	it("outros erros do banco sobem sem tradução", async () => {
		const falha = new Error("conexão perdida");
		await expect(repositorioCom(falha).criar(usuario)).rejects.toBe(falha);
		await expect(repositorioCom(erroConhecido("P1001")).excluir(usuario.id, evento)).rejects.toBeInstanceOf(
			Prisma.PrismaClientKnownRequestError,
		);
	});
});
