import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
    const adminEmail = process.env.ADMIN_EMAIL;
    if (!adminEmail) {
        console.log("No ADMIN_EMAIL set. Skipping admin seed.");
        return;
    }

    const user = await prisma.user.findUnique({ where: { email: adminEmail } });
    if (!user) {
        console.log(`User with email ${adminEmail} not found. Register first, then run seed.`);
        return;
    }

    if (user.role === "admin") {
        console.log(`${adminEmail} is already an admin.`);
        return;
    }

    await prisma.user.update({
        where: { email: adminEmail },
        data: { role: "admin" },
    });

    console.log(`${adminEmail} has been promoted to admin.`);
}

main()
    .catch(console.error)
    .finally(() => prisma.$disconnect());
