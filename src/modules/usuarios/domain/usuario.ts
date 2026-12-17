import { randomUUID } from "node:crypto";

export type DadosUsuario = {
	id: string;
	nome: string;
	email: string;
	senhaHash: string;
	criadoEm: Date;
	atualizadoEm: Date;
};

export class Usuario {
	readonly id: string;
	readonly nome: string;
	readonly email: string;
	readonly senhaHash: string;
	readonly criadoEm: Date;
	readonly atualizadoEm: Date;

	private constructor(dados: DadosUsuario) {
		this.id = dados.id;
		this.nome = dados.nome;
		this.email = dados.email;
		this.senhaHash = dados.senhaHash;
		this.criadoEm = dados.criadoEm;
		this.atualizadoEm = dados.atualizadoEm;
	}

	/** Usuário novo, com id gerado. O e-mail já deve vir normalizado (`Email.criar`). */
	static novo(dados: { nome: string; email: string; senhaHash: string }): Usuario {
		const agora = new Date();
		return new Usuario({ ...dados, id: randomUUID(), criadoEm: agora, atualizadoEm: agora });
	}

	/** Reconstrói um usuário já gravado. */
	static restaurar(dados: DadosUsuario): Usuario {
		return new Usuario(dados);
	}
}
