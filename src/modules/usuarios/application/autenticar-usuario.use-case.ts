import { Inject, Injectable } from "@nestjs/common";
import { randomUUID } from "node:crypto";
import { ErroDominio } from "../../../common/errors/erro-dominio";
import { Email } from "../domain/email";
import { EMISSOR_TOKEN, type EmissorToken } from "./emissor-token";
import { HASH_SENHA, type HashSenha } from "./hash-senha";
import { USUARIOS_REPOSITORIO, type UsuariosRepositorio } from "./usuarios.repositorio";

export type DadosLogin = { email: string; senha: string };
export type TokenAcesso = { accessToken: string; tokenType: "Bearer"; expiresIn: number };

const credenciaisInvalidas = () => new ErroDominio("CREDENCIAIS_INVALIDAS", "E-mail ou senha inválidos", 401);

@Injectable()
export class AutenticarUsuarioUseCase {
	private hashFalso?: Promise<string>;

	constructor(
		@Inject(USUARIOS_REPOSITORIO) private readonly usuarios: UsuariosRepositorio,
		@Inject(HASH_SENHA) private readonly hashSenha: HashSenha,
		@Inject(EMISSOR_TOKEN) private readonly emissor: EmissorToken,
	) {}

	async executar(dados: DadosLogin): Promise<TokenAcesso> {
		const usuario = await this.buscar(dados.email);
		// Sem usuário, confere a senha contra um hash qualquer: a resposta leva o mesmo tempo e não revela se o e-mail existe.
		const hash = usuario?.senhaHash ?? (await this.obterHashFalso());
		const senhaConfere = await this.hashSenha.verificar(hash, dados.senha);
		if (!usuario || !senhaConfere) throw credenciaisInvalidas();
		return { accessToken: await this.emissor.emitir(usuario), tokenType: "Bearer", expiresIn: this.emissor.expiraEmSegundos };
	}

	private async buscar(email: string) {
		try {
			return await this.usuarios.buscarPorEmail(Email.criar(email).valor);
		} catch (erro) {
			if (erro instanceof ErroDominio && erro.codigo === "EMAIL_INVALIDO") return null;
			throw erro;
		}
	}

	private obterHashFalso(): Promise<string> {
		this.hashFalso ??= this.hashSenha.gerar(randomUUID());
		return this.hashFalso;
	}
}
