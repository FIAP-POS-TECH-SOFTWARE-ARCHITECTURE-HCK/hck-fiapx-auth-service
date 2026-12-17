import { Inject, Injectable } from "@nestjs/common";
import { Email } from "../domain/email";
import { Usuario } from "../domain/usuario";
import { HASH_SENHA, type HashSenha } from "./hash-senha";
import { USUARIOS_REPOSITORIO, type UsuariosRepositorio } from "./usuarios.repositorio";

export type DadosCadastro = { nome: string; email: string; senha: string };
export type UsuarioCadastrado = { id: string; nome: string; email: string };

@Injectable()
export class CadastrarUsuarioUseCase {
	constructor(
		@Inject(USUARIOS_REPOSITORIO) private readonly usuarios: UsuariosRepositorio,
		@Inject(HASH_SENHA) private readonly hashSenha: HashSenha,
	) {}

	async executar(dados: DadosCadastro): Promise<UsuarioCadastrado> {
		const email = Email.criar(dados.email);
		const senhaHash = await this.hashSenha.gerar(dados.senha);
		const usuario = await this.usuarios.criar(Usuario.novo({ nome: dados.nome, email: email.valor, senhaHash }));
		return { id: usuario.id, nome: usuario.nome, email: usuario.email };
	}
}
