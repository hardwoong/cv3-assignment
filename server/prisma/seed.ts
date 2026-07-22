import { prisma } from '../src/prisma';
import {
  TOP_CATEGORIES,
  SUB_CATEGORIES,
  type CategorySeed,
} from '../src/utils/categories.util';

/**
 * 카테고리 마스터 seed.
 *
 * 자기참조 FK(parent_id → cid) 때문에 반드시 상위 분류를 먼저 insert 해야
 * 하위 분류의 parentId 참조가 깨지지 않는다.
 *
 * upsert 로 작성해 반복 실행해도 중복 없이 동일한 상태가 되도록(idempotent) 한다.
 */
async function seedCategories(categories: CategorySeed[]): Promise<void> {
  for (const category of categories) {
    await prisma.category.upsert({
      where: { cid: category.cid },
      update: { name: category.name, parentId: category.parentId },
      create: {
        cid: category.cid,
        name: category.name,
        parentId: category.parentId,
      },
    });
  }
}

async function main(): Promise<void> {
  // 1) 상위 12개 먼저
  await seedCategories(TOP_CATEGORIES);
  // 2) 하위 258개
  await seedCategories(SUB_CATEGORIES);

  const count = await prisma.category.count();
  console.log(`seeded categories: ${count}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
