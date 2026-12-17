import { IsString, Length, MaxLength } from "class-validator";

export class CadastroDto {
	@IsString()
	@Length(2, 100)
	nome!: string;

	// Formato conferido por Email.criar depois do trim (aceita " Maria@Exemplo.com ").
	@IsString()
	@MaxLength(320)
	email!: string;

	@IsString()
	@Length(8, 72)
	senha!: string;
}
