import { Router } from 'express';
import { verifyToken, requireRole } from '../middleware/auth.middleware.js';
import { getAllHorses, getRealHorses, getHypoHorses, getPedigree, addHorse, updateHorse, deleteHorse } from '../controllers/horse.controller.js';

const router = Router();

router.get('/', getAllHorses);
router.get('/real', getRealHorses);
router.get('/hypo', getHypoHorses);

// PROTECTED ROUTES
router.get('/:id/pedigree', verifyToken, getPedigree);
router.post('/', verifyToken, requireRole(['admin', 'owner']), addHorse);
router.put('/:id', verifyToken, requireRole(['admin', 'owner']), updateHorse);
router.delete('/:id', verifyToken, requireRole(['admin', 'owner']), deleteHorse);

export default router;