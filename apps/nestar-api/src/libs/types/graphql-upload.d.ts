declare module 'graphql-upload' {
    import type { ReadStream } from 'node:fs';
    import type { RequestHandler } from 'express';
    import type { GraphQLScalarType } from 'graphql';

    export interface FileUpload {
        filename: string;
        mimetype: string;
        createReadStream(): ReadStream;
    }

    export const GraphQLUpload: GraphQLScalarType;
    export function graphqlUploadExpress(options?: { maxFileSize?: number; maxFiles?: number }): RequestHandler;
}
