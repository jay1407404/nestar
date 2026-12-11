declare module 'bcryptjs' {
    const bcrypt: {
        genSalt(): Promise<string>;
        hash(password: string, salt: string): Promise<string>;
        compare(password: string, hash: string): Promise<boolean>;
    };

    export default bcrypt;
}
