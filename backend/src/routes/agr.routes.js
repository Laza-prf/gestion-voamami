const express = require("express");
const router = express.Router();
const { body } = require("express-validator");

const authMiddleware = require("../middlewares/auth.middleware.js");
const validationMiddleware = require("../middlewares/validation.middleware.js");
const agrController = require("../controllers/agr.controller.js");

const validations = [
    body("libelle")
        .isString()
        .withMessage("Le libellé doit être du texte")
        .trim()
        .notEmpty()
        .withMessage("Le libellé est requis")
        .isLength({ max: 100 })
        .withMessage("Le libellé ne peut pas dépasser 100 caractères"),
    body("description")
        .optional({ nullable: true })
        .isString()
        .withMessage("La description doit être du texte")
        .isLength({ max: 255 })
        .withMessage("La description ne peut pas dépasser 255 caractères"),
    body("actif")
        .optional()
        .isIn([0, 1, "0", "1", true, false])
        .withMessage("Le statut actif doit être valide")
];

router.get("/", authMiddleware, agrController.findAll);
router.get("/:id", authMiddleware, agrController.findById);

router.post(
    "/",
    authMiddleware,
    validations,
    validationMiddleware,
    agrController.create
);
router.put(
    "/:id",
    authMiddleware,
    validations,
    validationMiddleware,
    agrController.update
);
router.delete("/:id", authMiddleware, agrController.delete);

module.exports = router;
