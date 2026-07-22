import { Router } from 'express';
import { parseApiType } from '../constants/broadcastType';
import { ensureFreshBroadcasts } from '../services/collect.service';
import { getBroadcasts } from '../services/broadcast.service';

const router = Router();

// GET /api/broadcasts?type=live|homeshopping
router.get('/broadcasts', async (req, res) => {
  const type = parseApiType(req.query.type);
  if (!type) {
    res
      .status(400)
      .json({ error: 'invalid type. use ?type=live or ?type=homeshopping' });
    return;
  }

  try {
    // 마지막 수집이 오래됐으면(TTL 초과) 다시 수집한 뒤 조회한다.
    await ensureFreshBroadcasts(type);
    const items = await getBroadcasts(type);
    res.json({ type, items });
  } catch (error) {
    console.error('failed to serve broadcasts:', error);
    res.status(502).json({ error: 'failed to fetch broadcasts from upstream' });
  }
});

export default router;
