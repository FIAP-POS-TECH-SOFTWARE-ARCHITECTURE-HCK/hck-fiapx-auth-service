import { ErroDominio } from "../../../common/errors/erro-dominio";

export class EmailJaCadastrado extends ErroDominio {
	constructor() {
		super("EMAIL_JA_CADASTRADO", "E-mail já cadastrado", 409);
	}
}

export class UsuarioNaoEncontrado extends ErroDominio {
	constructor() {
		super("USUARIO_NAO_ENCONTRADO", "Usuário não encontrado", 404);
	}
}
