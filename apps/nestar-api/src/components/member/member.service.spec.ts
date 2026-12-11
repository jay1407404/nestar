import { expect, it, vi } from 'vitest';
import { AuthService } from '../auth/auth.service.js';
import { MemberService } from './member.service.js';

it('stores a password hash that can be used to log in', async () => {
    const input = { memberNick: 'member', memberPhone: '1234567890', memberPassword: 'secret123' };
    const create = vi.fn(async (member: typeof input) => member);
    const exec = vi.fn();
    const findOne = vi.fn(() => ({ select: () => ({ exec }) }));
    const service = new MemberService(
        { create, findOne } as unknown as ConstructorParameters<typeof MemberService>[0],
        new AuthService(),
    );

    const saved = await service.signup(input);
    expect(saved.memberPassword).not.toBe(input.memberPassword);
    exec.mockResolvedValue(saved);

    await expect(service.login(input)).resolves.toBe(saved);
    await expect(service.login({ ...input, memberPassword: 'wrong123' })).rejects.toThrow();
});
