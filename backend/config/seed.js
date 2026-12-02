import dotenv from 'dotenv';
dotenv.config();
import mongoose from 'mongoose';
import User from '../models/User.js';

const users = JSON.parse(process.env.SEED_USERS_JSON || 'null');

const run = async () => {
  if (!Array.isArray(users) || users.length === 0) {
    throw new Error('Defina SEED_USERS_JSON com os usuários autorizados a serem criados.');
  }
  if (users.some((user) => !user.name || !user.email || !user.password || !user.role)) {
    throw new Error('Cada usuário precisa de nome, e-mail, senha e perfil.');
  }

  await mongoose.connect(process.env.MONGO_URI);
  for (const u of users) {
    const exists = await User.findOne({ email: u.email });
    if (!exists) await User.create(u);
    else console.log(`Já existe: ${u.email}`);
  }
  console.log(`Seed concluído para ${users.length} usuário(s).`);
  process.exit(0);
};

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
