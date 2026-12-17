import { Injectable } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../../../common/prisma/prisma.service";
import type { EnvelopeEvento } from "../../mensageria/envelope";
import { gravarNoOutbox } from "../../mensageria/outbox.prisma";
import type { UsuariosRepositorio } from "../application/usuarios.repositorio";
import { EmailJaCadastrado, UsuarioNaoEncontrado } from "../domain/erros";
import { Usuario } from "../domain/usuario";

const erroPrisma = (erro: unknown, codigo: string): boolean =>
	erro instanceof Prisma.PrismaClientKnownRequestError && erro.code === codigo;

@Injectable()
export class UsuariosPrismaRepositorio implements UsuariosRepositorio {
	constructor(private readonly prisma: PrismaService) {}

	async criar(usuario: Usuario): Promise<Usuario> {
		try {
			const linha = await this.prisma.usuario.create({
				data: { id: usuario.id, nome: usuario.nome, email: usuario.email, senhaHash: usuario.senhaHash },
			});
			return Usuario.restaurar(linha);
		} catch (erro) {
			if (erroPrisma(erro, "P2002")) throw new EmailJaCadastrado();
			throw erro;
		}
	}

	async buscarPorEmail(email: string): Promise<Usuario | null> {
		const linha = await this.prisma.usuario.findUnique({ where: { email } });
		return linha ? Usuario.restaurar(linha) : null;
	}

	async buscarPorId(id: string): Promise<Usuario | null> {
		const linha = await this.prisma.usuario.findUnique({ where: { id } });
		return linha ? Usuario.restaurar(linha) : null;
	}

	async excluir(id: string, evento: EnvelopeEvento): Promise<void> {
		try {
			await this.prisma.$transaction([this.prisma.usuario.delete({ where: { id } }), gravarNoOutbox(this.prisma, evento)]);
		} catch (erro) {
			if (erroPrisma(erro, "P2025")) throw new UsuarioNaoEncontrado();
			throw erro;
		}
	}
}
