import { Router, type IRouter } from "express";
import authRouter from "./auth";
import healthRouter from "./health";
import rfqsRouter from "./rfqs";
import manufacturersRouter from "./manufacturers";
import productsRouter from "./products";
import suppliersRouter from "./suppliers";
import installersRouter from "./installers";
import adminRouter from "./admin";
import quotesRouter from "./quotes";
import installerApplicationsRouter from "./installer-applications";
import projectsRouter from "./projects";
import installerPortalRouter from "./installer-portal";
import storageRouter from "./storage";
import customerPortalRouter from "./customer-portal";
import marketDataRouter from "./market-data";
import feeRouter from "./fee";

const router: IRouter = Router();

router.use(authRouter);
router.use(healthRouter);
router.use(storageRouter);
router.use(rfqsRouter);
router.use(manufacturersRouter);
router.use(productsRouter);
router.use(suppliersRouter);
router.use(installersRouter);
router.use(adminRouter);
router.use(quotesRouter);
router.use(installerApplicationsRouter);
router.use(projectsRouter);
router.use(installerPortalRouter);
router.use(customerPortalRouter);
router.use(marketDataRouter);
router.use(feeRouter);

export default router;
