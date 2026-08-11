import { Router, type IRouter } from "express";
import healthRouter from "./health";
import rfqsRouter from "./rfqs";
import manufacturersRouter from "./manufacturers";
import productsRouter from "./products";
import suppliersRouter from "./suppliers";
import installersRouter from "./installers";
import adminRouter from "./admin";
import quotesRouter from "./quotes";

const router: IRouter = Router();

router.use(healthRouter);
router.use(rfqsRouter);
router.use(manufacturersRouter);
router.use(productsRouter);
router.use(suppliersRouter);
router.use(installersRouter);
router.use(adminRouter);
router.use(quotesRouter);

export default router;
