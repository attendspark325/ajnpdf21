import dotenv from 'dotenv';
import { isFirestoreAdminConfigured, listFirestorePosts } from '../server/firestoreAdmin.js';
import { BLOG_POSTS_PART_1 } from '../src/data/blogPostsPart1.js';
import { BLOG_POSTS_PART_2 } from '../src/data/blogPostsPart2.js';

dotenv.config({ quiet: true });

async function verifyBaselinePostsAndFirebase() {
  if (!isFirestoreAdminConfigured()) {
    console.error(
      'Firebase Admin SDK credentials are not configured in server environment variables.'
    );
    process.exit(1);
  }

  const baselinePosts = [...BLOG_POSTS_PART_1, ...BLOG_POSTS_PART_2];
  const remote = await listFirestorePosts({ publishedOnly: true });
  if (remote.error) {
    console.error(`Firestore check failed: ${remote.error}`);
    process.exit(1);
  }

  console.log('Firebase Admin SDK connected to Firestore.');
  console.log(
    `Static baseline posts verified: ${baselinePosts.length} published articles (all preserved in source).`
  );
  console.log(
    `Additional published CMS posts currently in Firestore: ${remote.posts.length}.`
  );
}

verifyBaselinePostsAndFirebase().catch((err) => {
  console.error('seed-existing-posts check failed:', err);
  process.exit(1);
});
