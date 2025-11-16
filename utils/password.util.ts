import bcrypt from 'bcrypt';

const BCRYPT_ROUNDS = parseInt(process.env.BCRYPT_ROUNDS || '12', 10);

class password_util {
  async hash_password(password: string): Promise<string> {
    try {
      // console.log('FILE: password.util.ts | hash_password | Hashing password');
      return await bcrypt.hash(password, BCRYPT_ROUNDS);
    } catch (error: any) {
      // console.error('FILE: password.util.ts | hash_password | Error:', error);
      throw error;
    }
  }

  async compare_password(password: string, hashed_password: string): Promise<boolean> {
    try {
      // console.log('FILE: password.util.ts | compare_password | Comparing password');
      return await bcrypt.compare(password, hashed_password);
    } catch (error: any) {
      // console.error('FILE: password.util.ts | compare_password | Error:', error);
      throw error;
    }
  }
}

export default new password_util();

