import { Inject, Injectable } from "@nestjs/common";
import { UsuarioNaoEncontrado } from "../domain/erros";
import { USUARIOS_REPOSITORIO, type UsuariosRepositorio } from "./usuarios.repositorio";

export type PerfilUsuario = { id: string; nome: string; email: string; criadoEm: Date };

@Injectable()
export class ConsultarUsuarioUseCase {
	constructor(@Inject(USUARIOS_REPOSITORIO) private readonly usuarios: UsuariosRepositorio) {}

	async executar(id: string): Promise<PerfilUsuario> {
		const usuario = await this.usuarios.buscarPorId(id);
		if (!usuario) throw new UsuarioNaoEncontrado();
		return { id: usuario.id, nome: usuario.nome, email: usuario.email, criadoEm: usuario.criadoEm };
	}
}
