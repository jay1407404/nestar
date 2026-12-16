import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { AuthService } from '../auth.service.js';
import { Message } from '../../../libs/enums/common.enum.js';

@Injectable()
export class AuthGuard implements CanActivate {
	constructor(private authService: AuthService) {}

	async canActivate(context: ExecutionContext): Promise<boolean> {
		console.info('--- @guard() Authentication [AuthGuard] ---');

		if (context.getType<'graphql'>() === 'graphql') {
			const request = context.getArgByIndex(2).req;

			const bearerToken = request.headers.authorization;
			if (!bearerToken) throw new UnauthorizedException(Message.TOKEN_NOT_EXIST);

			if (/^Bearer\s+Bearer\b/i.test(bearerToken)) {
				throw new UnauthorizedException('Remove the extra Bearer prefix from the Postman token field.');
			}
			if (bearerToken.includes('{{')) {
				throw new UnauthorizedException('Unresolved token variable. Select your Postman environment and run login again.');
			}
			const token = /^Bearer\s+([\w-]+\.[\w-]+\.[\w-]+)$/i.exec(bearerToken.trim())?.[1];
			if (!token) throw new UnauthorizedException('Expected a Bearer token. Use the accessToken returned by login.');

			const authMember = await this.authService.verifyToken(token).catch((error: unknown) => {
				if (error instanceof Error && ['JsonWebTokenError', 'TokenExpiredError', 'NotBeforeError'].includes(error.name)) {
					throw new UnauthorizedException('Invalid or expired access token. Log in again.');
				}
				throw error;
			});
			if (!authMember) throw new UnauthorizedException(Message.NOT_AUTHENTICATED);

			console.log('memberNick[auth] =>', authMember.memberNick);
			request.body.authMember = authMember;

			return true;
		}

		return false;
	}
}
