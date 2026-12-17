export const HASH_SENHA = Symbol("HashSenha");

export interface HashSenha {
	gerar(senha: string): Promise<string>;
	verificar(hash: string, senha: string): Promise<boolean>;
}
