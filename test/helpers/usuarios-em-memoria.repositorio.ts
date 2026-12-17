import type { UsuariosRepositorio } from "../../src/modules/usuarios/application/usuarios.repositorio";
import { EmailJaCadastrado, UsuarioNaoEncontrado } from "../../src/modules/usuarios/domain/erros";
import type { Usuario } from "../../src/modules/usuarios/domain/usuario";
import type { EnvelopeEvento } from "../../src/modules/mensageria/envelope";

/** Repositório em memória com as mesmas regras do Prisma (e-mail único, outbox junto da exclusão). */
export class UsuariosEmMemoriaRepositorio implements UsuariosRepositorio {
	readonly usuarios = new Map<string, Usuario>();
	readonly outbox: EnvelopeEvento[] = [];

	async criar(usuario: Usuario): Promise<Usuario> {
		if (await this.buscarPorEmail(usuario.email)) throw new EmailJaCadastrado();
		this.usuarios.set(usuario.id, usuario);
		return usuario;
	}

	async buscarPorEmail(email: string): Promise<Usuario | null> {
		return [...this.usuarios.values()].find((u) => u.email === email) ?? null;
	}

	async buscarPorId(id: string): Promise<Usuario | null> {
		return this.usuarios.get(id) ?? null;
	}

	async excluir(id: string, evento: EnvelopeEvento): Promise<void> {
		if (!this.usuarios.delete(id)) throw new UsuarioNaoEncontrado();
		this.outbox.push(evento);
	}
}

/** Hash de senha falso e rápido para testes de unidade (o argon2 real tem teste próprio). */
export const hashSenhaFalso = {
	gerar: async (senha: string): Promise<string> => `hash:${senha}`,
	verificar: async (hash: string, senha: string): Promise<boolean> => hash === `hash:${senha}`,
};
