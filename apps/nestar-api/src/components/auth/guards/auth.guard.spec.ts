import type { ExecutionContext } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { expect, it } from 'vitest';
import { AuthService } from '../auth.service.js';
import { AuthGuard } from './auth.guard.js';

const jwt = new JwtService({ secret: 'local-test-only' });
const guard = new AuthGuard(new AuthService(jwt));
function request(authorization: string) {
    const req = { headers: { authorization }, body: {} };
    const context = { getType: () => 'graphql', getArgByIndex: () => ({ req }) } as unknown as ExecutionContext;
    return { req, result: guard.canActivate(context) };
}

it.each([
    ['Bearer Bearer abc.def.ghi', 'extra Bearer'],
    ['Bearer {{nestarUploadToken}}', 'Unresolved token'],
    ['Bearer undefined', 'accessToken'],
    ['Bearer abc.def.ghi', 'Invalid or expired'],
])('rejects %s with actionable guidance', async (header, message) => {
    await expect(request(header).result).rejects.toThrow(message);
});

it('authenticates a signed JWT and attaches the member', async () => {
    const token = jwt.sign({ _id: '123456789012345678901234', memberNick: 'test' });
    const { req, result } = request('Bearer  ' + token);
    await expect(result).resolves.toBe(true);
    expect(req.body).toMatchObject({ authMember: { memberNick: 'test' } });
});
