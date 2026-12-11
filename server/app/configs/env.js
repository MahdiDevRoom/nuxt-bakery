import process from 'node:process';
import * as schema from '../schema/index.js';

process.loadEnvFile();
export default schema.env.parse(process.env);
