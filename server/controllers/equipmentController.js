// AgriConnect - Equipment Catalog & Comparison Controller
// Developer: Varsha Patil

const db = require('../db');
const proxyService = require('../services/proxyService');

// Haversine formula helper
function haversine(lat1, lon1, lat2, lon2) {
  const R = 6371; // km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
            Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
            Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return Math.round(R * c * 10) / 10;
}

async function getEquipmentList(req, res) {
  try {
    const {
      typeId, typeCode, minPrice, maxPrice, minRating,
      district, taluk, search, sortBy = 'rating_desc',
      page = 1, limit = 12, farmerLat, farmerLon
    } = req.query;

    let conditions = ["e.status = 'active'"];
    let params = [];

    if (typeId) {
      conditions.push("e.type_id = ?");
      params.push(Number(typeId));
    } else if (typeCode) {
      conditions.push("et.code = ?");
      params.push(typeCode);
    }

    if (minPrice) {
      conditions.push("e.base_rate_per_acre >= ?");
      params.push(Number(minPrice));
    }
    if (maxPrice) {
      conditions.push("e.base_rate_per_acre <= ?");
      params.push(Number(maxPrice));
    }
    if (minRating) {
      conditions.push("e.rating >= ?");
      params.push(Number(minRating));
    }
    if (district) {
      conditions.push("e.district LIKE ?");
      params.push(`%${district}%`);
    }
    if (taluk) {
      conditions.push("e.taluk LIKE ?");
      params.push(`%${taluk}%`);
    }
    if (search) {
      conditions.push("(e.model_name LIKE ? OR e.village LIKE ? OR e.taluk LIKE ? OR et.name_en LIKE ? OR u.full_name LIKE ?)");
      const term = `%${search}%`;
      params.push(term, term, term, term, term);
    }

    // Sort order
    let orderClause = "e.rating DESC";
    if (sortBy === 'price_asc') orderClause = "e.base_rate_per_acre ASC";
    else if (sortBy === 'price_desc') orderClause = "e.base_rate_per_acre DESC";
    else if (sortBy === 'popularity_desc') orderClause = "e.total_reviews DESC";

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    // Total count query
    const countSql = `
      SELECT COUNT(*) as total 
      FROM equipment e
      JOIN equipment_types et ON e.type_id = et.id
      JOIN owners o ON e.owner_id = o.id
      JOIN users u ON o.user_id = u.id
      ${whereClause}
    `;
    const totalCount = db.queryOne(countSql, params)?.total || 0;

    // Data query
    const offset = (Math.max(1, Number(page)) - 1) * Number(limit);
    const dataSql = `
      SELECT 
        e.*,
        et.code as type_code,
        et.name_en as type_name_en,
        et.name_kn as type_name_kn,
        et.best_for,
        u.full_name as owner_name,
        u.phone as owner_phone,
        o.business_name,
        o.total_rating as owner_rating,
        o.kyc_status,
        (SELECT image_url FROM equipment_images WHERE equipment_id = e.id AND is_primary = 1 LIMIT 1) as primary_image
      FROM equipment e
      JOIN equipment_types et ON e.type_id = et.id
      JOIN owners o ON e.owner_id = o.id
      JOIN users u ON o.user_id = u.id
      ${whereClause}
      ORDER BY ${orderClause}
      LIMIT ? OFFSET ?
    `;

    const items = db.queryAll(dataSql, [...params, Number(limit), offset]);

    // Compute distance if farmerLat/Lon provided
    const userLat = farmerLat ? Number(farmerLat) : null;
    const userLon = farmerLon ? Number(farmerLon) : null;

    const enrichedItems = items.map(item => {
      let distanceKm = null;
      if (userLat && userLon && item.latitude && item.longitude) {
        distanceKm = haversine(userLat, userLon, item.latitude, item.longitude);
      }
      return {
        ...item,
        distanceKm
      };
    });

    return res.json({
      success: true,
      data: enrichedItems,
      pagination: {
        total: totalCount,
        page: Number(page),
        limit: Number(limit),
        totalPages: Math.ceil(totalCount / Number(limit))
      }
    });
  } catch (err) {
    console.error('[EQUIPMENT LIST ERROR]', err);
    return res.status(500).json({ success: false, error: err.message });
  }
}

async function getEquipmentDetail(req, res) {
  try {
    const { id } = req.params;
    const item = db.queryOne(`
      SELECT 
        e.*,
        et.code as type_code,
        et.name_en as type_name_en,
        et.name_kn as type_name_kn,
        et.description_en as type_desc_en,
        et.description_kn as type_desc_kn,
        et.suitable_crops,
        et.best_for,
        u.full_name as owner_name,
        u.phone as owner_phone,
        o.business_name,
        o.total_rating as owner_rating,
        o.review_count as owner_reviews,
        o.kyc_status
      FROM equipment e
      JOIN equipment_types et ON e.type_id = et.id
      JOIN owners o ON e.owner_id = o.id
      JOIN users u ON o.user_id = u.id
      WHERE e.id = ?
    `, [id]);

    if (!item) {
      return res.status(404).json({ success: false, error: 'Equipment not found' });
    }

    // Fetch images
    const images = db.queryAll('SELECT image_url, is_primary FROM equipment_images WHERE equipment_id = ?', [id]);

    // Fetch recent reviews
    const reviews = db.queryAll(`
      SELECT r.*, u.full_name as farmer_name
      FROM reviews r
      JOIN farmers f ON r.farmer_id = f.id
      JOIN users u ON f.user_id = u.id
      WHERE r.equipment_id = ?
      ORDER BY r.created_at DESC
      LIMIT 10
    `, [id]);

    return res.json({
      success: true,
      data: {
        ...item,
        images: images.length > 0 ? images.map(i => i.image_url) : [item.type_id === 1 ? '/images/equipment/drone_agras.svg' : (item.type_id === 2 ? '/images/equipment/knapsack_power.svg' : '/images/equipment/tractor_sprayer.svg')],
        reviews
      }
    });
  } catch (err) {
    console.error('[EQUIPMENT DETAIL ERROR]', err);
    return res.status(500).json({ success: false, error: err.message });
  }
}

async function getEquipmentTypes(req, res) {
  try {
    const types = db.queryAll(`
      SELECT et.*, COUNT(e.id) as active_units
      FROM equipment_types et
      LEFT JOIN equipment e ON e.type_id = et.id AND e.status = 'active'
      GROUP BY et.id
      ORDER BY et.id ASC
    `);
    return res.json({ success: true, data: types });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
}

async function compareEquipment(req, res) {
  try {
    const ids = req.query.ids ? req.query.ids.split(',').map(Number).filter(Boolean) : [];
    if (ids.length === 0 || ids.length > 4) {
      return res.status(400).json({ success: false, error: 'Provide between 1 and 4 equipment IDs for comparison.' });
    }

    const placeholders = ids.map(() => '?').join(',');
    const items = db.queryAll(`
      SELECT 
        e.*,
        et.name_en as type_name_en,
        et.name_kn as type_name_kn,
        et.best_for,
        u.full_name as owner_name,
        o.total_rating as owner_rating,
        (SELECT image_url FROM equipment_images WHERE equipment_id = e.id AND is_primary = 1 LIMIT 1) as primary_image
      FROM equipment e
      JOIN equipment_types et ON e.type_id = et.id
      JOIN owners o ON e.owner_id = o.id
      JOIN users u ON o.user_id = u.id
      WHERE e.id IN (${placeholders})
    `, ids);

    return res.json({ success: true, data: items });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
}

async function getFeaturedAndTopOwners(req, res) {
  try {
    const featured = db.queryAll(`
      SELECT 
        e.id, e.model_name, e.type_id, e.base_rate_per_acre, e.rating, e.total_reviews,
        e.village, e.taluk, e.district,
        et.name_en as type_name_en, et.name_kn as type_name_kn,
        (SELECT image_url FROM equipment_images WHERE equipment_id = e.id AND is_primary = 1 LIMIT 1) as primary_image
      FROM equipment e
      JOIN equipment_types et ON e.type_id = et.id
      WHERE e.status = 'active'
      ORDER BY e.rating DESC, e.total_reviews DESC
      LIMIT 8
    `);

    const topOwners = db.queryAll(`
      SELECT 
        o.id, o.business_name, o.taluk, o.district, o.total_rating, o.review_count,
        u.full_name as owner_name, u.phone,
        COUNT(e.id) as fleet_size
      FROM owners o
      JOIN users u ON o.user_id = u.id
      LEFT JOIN equipment e ON e.owner_id = o.id AND e.status = 'active'
      WHERE o.kyc_status = 'verified'
      GROUP BY o.id
      ORDER BY o.total_rating DESC, o.review_count DESC
      LIMIT 10
    `);

    return res.json({ success: true, featured, topOwners });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
}

async function toggleWishlist(req, res) {
  try {
    if (!req.user) return res.status(401).json({ success: false, error: 'Login required' });
    const { equipmentId } = req.body;
    const farmer = db.queryOne('SELECT id FROM farmers WHERE user_id = ?', [req.user.userId]);
    if (!farmer) return res.status(403).json({ success: false, error: 'Only farmers can save to wishlist' });

    const existing = db.queryOne('SELECT id FROM wishlists WHERE farmer_id = ? AND equipment_id = ?', [farmer.id, equipmentId]);
    if (existing) {
      db.run('DELETE FROM wishlists WHERE id = ?', [existing.id]);
      return res.json({ success: true, saved: false, message: 'Removed from wishlist' });
    } else {
      db.run('INSERT INTO wishlists (farmer_id, equipment_id) VALUES (?, ?)', [farmer.id, equipmentId]);
      return res.json({ success: true, saved: true, message: 'Added to wishlist' });
    }
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
}

async function getWishlist(req, res) {
  try {
    if (!req.user) return res.status(401).json({ success: false, error: 'Login required' });
    const farmer = db.queryOne('SELECT id FROM farmers WHERE user_id = ?', [req.user.userId]);
    if (!farmer) return res.json({ success: true, data: [] });

    const items = db.queryAll(`
      SELECT w.id as wishlist_id, e.*, et.name_en as type_name_en, et.name_kn as type_name_kn
      FROM wishlists w
      JOIN equipment e ON w.equipment_id = e.id
      JOIN equipment_types et ON e.type_id = et.id
      WHERE w.farmer_id = ?
    `, [farmer.id]);

    return res.json({ success: true, data: items });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
}

module.exports = {
  getEquipmentList,
  getEquipmentDetail,
  getEquipmentTypes,
  compareEquipment,
  getFeaturedAndTopOwners,
  toggleWishlist,
  getWishlist
};
