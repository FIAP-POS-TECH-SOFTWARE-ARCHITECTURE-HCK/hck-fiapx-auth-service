import { Injectable } from "@nestjs/common";
import * as argon2 from "argon2";
import type { HashSenha } from "../application/hash-senha";

/** argon2id com os parâmetros padrão da biblioteca. */
@Injectable()
export class HashSenhaArgon2 implements HashSenha {
	gerar(senha: string): Promise<string> {
		return argon2.hash(senha, { type: argon2.argon2id });
	}

	async verificar(hash: string, senha: string): Promise<boolean> {
		try {
			return await argon2.verify(hash, senha);
		} catch {
			return false;
		}
	}
}
