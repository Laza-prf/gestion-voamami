const Agr = require("../models/agr.model.js");

exports.create = async (req, res, next) => {
    try {
        const agr = await Agr.create({
            libelle: req.body.libelle.trim(),
            description: req.body.description?.trim() || null,
            actif: req.body.actif ?? 1
        });

        return res.status(201).json({
            success: true,
            message: "AGR créé avec succès.",
            data: agr
        });
    } catch (error) {
        return next(error);
    }
};

exports.findAll = async (req, res, next) => {
    try {
        const agrs = await Agr.findAll();
        return res.json({
            success: true,
            data: agrs
        });
    } catch (error) {
        console.error(
            "Erreur récupération AGR :",
            error
        );

        return next(error);
    }
};


exports.findById = async (req, res, next) => {
    try {
        const agr = await Agr.findById(req.params.id);

        if (!agr) {
            return res.status(404).json({
                success: false,
                message: "AGR introuvable"
            });
        }

        return res.json({
            success: true,
            data: agr
        });
    } catch (error) {
        return next(error);
    }
};

exports.update = async (req, res, next) => {
    try {
        const id = req.params.id;
        const existing = await Agr.findById(id);
        if (!existing) {
            return res.status(404).json({
                success: false,
                message: "AGR introuvable"
            });
        }

        await Agr.update(id, {
            libelle: req.body.libelle.trim(),
            description: req.body.description?.trim() || null,
            actif: req.body.actif ?? 1
        });

        const updated = await Agr.findById(id);
        return res.json({
            success: true,
            message: "AGR mis à jour avec succès.",
            data: updated
        });
    } catch (error) {
        return next(error);
    }
};

exports.delete = async (req, res, next) => {
    try {
        const id = req.params.id;
        const existing = await Agr.findById(id);
        if (!existing) {
            return res.status(404).json({
                success: false,
                message: "AGR introuvable"
            });
        }

        await Agr.delete(id);
        return res.json({ success: true, message: "AGR supprimé avec succès." });
    } catch (error) {
        return next(error);
    }

};



