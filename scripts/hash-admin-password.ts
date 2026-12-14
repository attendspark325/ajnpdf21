import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import bcrypt from 'bcryptjs';

async function main() {
  const rl = readline.createInterface({ input, output });
  try {
    const password = await rl.question('Enter admin password to hash (min 12 chars recommended): ');
    if (!password || password.length < 10) {
      console.error('Please use a strong password of at least 10 characters.');
      process.exit(1);
    }
    const hash = await bcrypt.hash(password, 12);
    console.log('\nSet this value as ADMIN_PASSWORD_HASH in your server environment (never in Git):\n');
    console.log(hash);
    console.log('');
  } finally {
    rl.close();
  }
}

main().catch((err) => {
  console.error('Failed to hash password:', err);
  process.exit(1);
});
