import type { EnvelopeEvento } from "../../mensageria/envelope";
import type { Usuario } from "../domain/usuario";

export const USUARIOS_REPOSITORIO = Symbol("UsuariosRepositorio");

export interface UsuariosRepositorio {
	/** Lança `EmailJaCadastrado` se o e-mail já existe. */
	criar(usuario: Usuario): Promise<Usuario>;
	buscarPorEmail(email: string): Promise<Usuario | null>;
	buscarPorId(id: string): Promise<Usuario | null>;
	/** Apaga o usuário e grava o evento no outbox na mesma transação. Lança `UsuarioNaoEncontrado` se não existe. */
	excluir(id: string, evento: EnvelopeEvento): Promise<void>;
}
