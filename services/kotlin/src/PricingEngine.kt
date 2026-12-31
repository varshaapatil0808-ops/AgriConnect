package agriconnect

import com.sun.net.httpserver.HttpExchange
import com.sun.net.httpserver.HttpHandler
import com.sun.net.httpserver.HttpServer
import java.io.File
import java.io.OutputStream
import java.net.InetSocketAddress
import java.nio.charset.StandardCharsets
import java.sql.Connection
import java.sql.DriverManager
import java.time.LocalDate
import java.util.concurrent.Executors
import kotlin.math.*

/**
 * AgriConnect - Dynamic Booking & Pricing Engine (Port 5002)
 * Developed by: Varsha Patil
 */
object PricingEngine {
    private const val PORT = 5002
    private val DB_FILE = File("../../database/agriconnect.db").canonicalFile

    init {
        Class.forName("org.sqlite.JDBC")
    }

    private fun getConnection(): Connection {
        val candidates = listOf(
            System.getenv("AGRICONNECT_DB"),
            "database/agriconnect.db",
            "../database/agriconnect.db",
            "../../database/agriconnect.db"
        )
        val validPath = candidates.filterNotNull().map { File(it) }.firstOrNull { it.exists() }?.absolutePath
            ?: File("database/agriconnect.db").absolutePath
        return DriverManager.getConnection("jdbc:sqlite:$validPath")
    }

    @JvmStatic
    fun main(args: Array<String>) {
        val server = HttpServer.create(InetSocketAddress("127.0.0.1", PORT), 0)

        server.createContext("/health", HealthHandler())
        server.createContext("/api/health", HealthHandler())
        server.createContext("/api/pricing/calculate", CalculatePriceHandler())
        server.createContext("/api/pricing/group-split", GroupSplitHandler())
        server.createContext("/api/slots/check", SlotCheckHandler())
        server.createContext("/api/recommendations/score", RecommendationScoreHandler())

        server.executor = Executors.newFixedThreadPool(8)
        println("AgriConnect Kotlin Pricing & Booking Engine running on port $PORT...")
        server.start()
    }

    // --- Handlers ---

    class HealthHandler : HttpHandler {
        override fun handle(exchange: HttpExchange) {
            var dbOk = false
            try {
                getConnection().use { conn ->
                    val stmt = conn.createStatement()
                    val rs = stmt.executeQuery("SELECT 1")
                    if (rs.next()) dbOk = true
                }
            } catch (e: Exception) {
                dbOk = false
            }
            val response = """{"success":true,"service":"kotlin-pricing-engine","status":"healthy","port":5002,"database":$dbOk}"""
            sendJsonResponse(exchange, 200, response)
        }
    }

    class CalculatePriceHandler : HttpHandler {
        override fun handle(exchange: HttpExchange) {
            if ("OPTIONS".equals(exchange.requestMethod, ignoreCase = true)) {
                sendCors(exchange)
                return
            }
            if (!"POST".equals(exchange.requestMethod, ignoreCase = true)) {
                sendJsonResponse(exchange, 405, """{"success":false,"error":"Method Not Allowed"}""")
                return
            }

            try {
                val body = exchange.requestBody.bufferedReader(StandardCharsets.UTF_8).use { it.readText() }
                val equipmentId = extractJsonInt(body, "equipmentId") ?: 1
                val acres = extractJsonDouble(body, "acres") ?: 5.0
                val cropType = extractJsonString(body, "cropType") ?: "Paddy"
                val distanceKm = extractJsonDouble(body, "distanceKm") ?: 8.0
                val isGroupBooking = extractJsonBoolean(body, "isGroupBooking") ?: false
                val couponDiscount = extractJsonDouble(body, "couponDiscount") ?: 0.0

                var baseRate = 500.0
                var commissionRate = 10.0
                var typeId = 1

                getConnection().use { conn ->
                    val stmt = conn.prepareStatement("SELECT e.base_rate_per_acre, e.type_id, o.commission_rate FROM equipment e JOIN owners o ON e.owner_id = o.id WHERE e.id = ?")
                    stmt.setInt(1, equipmentId)
                    val rs = stmt.executeQuery()
                    if (rs.next()) {
                        baseRate = rs.getDouble("base_rate_per_acre")
                        typeId = rs.getInt("type_id")
                        commissionRate = rs.getDouble("commission_rate")
                    }
                }

                // 1. Crop Multiplier
                val cropMult = when {
                    cropType.contains("Cotton", true) || cropType.contains("Sugarcane", true) || cropType.contains("Arecanut", true) -> 1.10
                    cropType.contains("Maize", true) || cropType.contains("Bengal Gram", true) -> 1.05
                    else -> 1.00
                }

                // 2. Seasonal Demand Multiplier
                val currentMonth = LocalDate.now().monthValue
                val seasonMult = when (currentMonth) {
                    in 7..10 -> 1.15 // Kharif peak
                    11, 12, 1, 2 -> 1.10 // Rabi peak
                    else -> 1.00 // Summer normal
                }

                // 3. Distance Surcharge: first 3 km free, then Rs 8 per km
                val distanceSurcharge = if (distanceKm > 3.0) roundTwo((distanceKm - 3.0) * 8.0) else 0.0

                // 4. Demand Multiplier based on day-to-day dynamic load
                val demandMultiplier = 1.0

                // 5. Acreage base cost
                val acreageCost = roundTwo(baseRate * acres * cropMult)

                // 6. Subtotal before discounts
                val grossSubtotal = roundTwo((acreageCost * seasonMult * demandMultiplier) + distanceSurcharge)

                // 7. Group Discount (12% off for cooperative group orders)
                val groupDiscount = if (isGroupBooking) roundTwo(grossSubtotal * 0.12) else 0.0

                // 8. Net Subtotal
                val netSubtotal = max(100.0, roundTwo(grossSubtotal - groupDiscount - couponDiscount))

                // 9. GST 18%
                val gstRate = 18.0
                val taxGst = roundTwo(netSubtotal * (gstRate / 100.0))

                // 10. Grand Total
                val totalAmount = roundTwo(netSubtotal + taxGst)

                // 11. Platform Commission and Owner Payout
                val platformCommission = roundTwo(netSubtotal * (commissionRate / 100.0))
                val ownerPayout = roundTwo(netSubtotal - platformCommission)

                val responseJson = """
                {
                    "success": true,
                    "data": {
                        "equipmentId": $equipmentId,
                        "acres": $acres,
                        "cropType": "$cropType",
                        "baseRate": $baseRate,
                        "cropMultiplier": $cropMult,
                        "seasonMultiplier": $seasonMult,
                        "acreageCost": $acreageCost,
                        "distanceKm": $distanceKm,
                        "distanceSurcharge": $distanceSurcharge,
                        "demandMultiplier": $demandMultiplier,
                        "isGroupBooking": $isGroupBooking,
                        "groupDiscount": $groupDiscount,
                        "couponDiscount": $couponDiscount,
                        "subtotal": $netSubtotal,
                        "gstRate": $gstRate,
                        "taxGst": $taxGst,
                        "totalAmount": $totalAmount,
                        "platformCommissionRate": $commissionRate,
                        "platformCommission": $platformCommission,
                        "ownerPayout": $ownerPayout
                    }
                }
                """.trimIndent()

                sendJsonResponse(exchange, 200, responseJson)
            } catch (e: Exception) {
                sendJsonResponse(exchange, 500, """{"success":false,"error":"${e.message}"}""")
            }
        }
    }

    class GroupSplitHandler : HttpHandler {
        override fun handle(exchange: HttpExchange) {
            if ("OPTIONS".equals(exchange.requestMethod, ignoreCase = true)) {
                sendCors(exchange)
                return
            }
            try {
                val body = exchange.requestBody.bufferedReader(StandardCharsets.UTF_8).use { it.readText() }
                val targetAcres = extractJsonDouble(body, "targetAcres") ?: 20.0
                val discountPct = extractJsonDouble(body, "discountPercentage") ?: 12.0
                val ratePerAcre = extractJsonDouble(body, "ratePerAcre") ?: 500.0

                val discountedRate = roundTwo(ratePerAcre * (1.0 - (discountPct / 100.0)))
                val totalEstimatedCost = roundTwo(discountedRate * targetAcres * 1.18) // with GST

                val jsonResponse = """
                {
                    "success": true,
                    "data": {
                        "targetAcres": $targetAcres,
                        "standardRatePerAcre": $ratePerAcre,
                        "discountPercentage": $discountPct,
                        "effectiveRatePerAcre": $discountedRate,
                        "totalEstimatedCostWithGst": $totalEstimatedCost,
                        "savingsPerAcre": ${roundTwo(ratePerAcre - discountedRate)}
                    }
                }
                """.trimIndent()

                sendJsonResponse(exchange, 200, jsonResponse)
            } catch (e: Exception) {
                sendJsonResponse(exchange, 500, """{"success":false,"error":"${e.message}"}""")
            }
        }
    }

    class SlotCheckHandler : HttpHandler {
        override fun handle(exchange: HttpExchange) {
            if ("OPTIONS".equals(exchange.requestMethod, ignoreCase = true)) {
                sendCors(exchange)
                return
            }
            try {
                val body = exchange.requestBody.bufferedReader(StandardCharsets.UTF_8).use { it.readText() }
                val equipmentId = extractJsonInt(body, "equipmentId") ?: 1
                val slotDate = extractJsonString(body, "date") ?: LocalDate.now().plusDays(1).toString()
                val slotTime = extractJsonString(body, "timeSlot") ?: "morning"

                var isBooked = false
                var reason = ""

                getConnection().use { conn ->
                    // 1. Check availability_slots table
                    val stmt1 = conn.prepareStatement("SELECT is_booked FROM availability_slots WHERE equipment_id = ? AND slot_date = ? AND slot_time = ?")
                    stmt1.setInt(1, equipmentId)
                    stmt1.setString(2, slotDate)
                    stmt1.setString(3, slotTime)
                    val rs1 = stmt1.executeQuery()
                    if (rs1.next() && rs1.getInt("is_booked") == 1) {
                        isBooked = true
                        reason = "Slot already locked by owner or prior booking"
                    }

                    // 2. Check bookings table for active reservation
                    if (!isBooked) {
                        val stmt2 = conn.prepareStatement("SELECT id FROM bookings WHERE equipment_id = ? AND service_date = ? AND time_slot = ? AND status NOT IN ('cancelled', 'completed')")
                        stmt2.setInt(1, equipmentId)
                        stmt2.setString(2, slotDate)
                        stmt2.setString(3, slotTime)
                        val rs2 = stmt2.executeQuery()
                        if (rs2.next()) {
                            isBooked = true
                            reason = "Another farmer has already confirmed this slot"
                        }
                    }
                }

                val response = """
                {
                    "success": true,
                    "data": {
                        "equipmentId": $equipmentId,
                        "date": "$slotDate",
                        "timeSlot": "$slotTime",
                        "isAvailable": ${!isBooked},
                        "conflictReason": ${if (isBooked) "\"$reason\"" else "null"}
                    }
                }
                """.trimIndent()

                sendJsonResponse(exchange, 200, response)
            } catch (e: Exception) {
                sendJsonResponse(exchange, 500, """{"success":false,"error":"${e.message}"}""")
            }
        }
    }

    class RecommendationScoreHandler : HttpHandler {
        override fun handle(exchange: HttpExchange) {
            if ("OPTIONS".equals(exchange.requestMethod, ignoreCase = true)) {
                sendCors(exchange)
                return
            }
            try {
                val body = exchange.requestBody.bufferedReader(StandardCharsets.UTF_8).use { it.readText() }
                val farmerLat = extractJsonDouble(body, "farmerLat") ?: 17.3297
                val farmerLon = extractJsonDouble(body, "farmerLon") ?: 76.8343
                val typeId = extractJsonInt(body, "typeId") // null means all types
                val maxDist = extractJsonDouble(body, "maxDistanceKm") ?: 50.0

                val recommendations = mutableListOf<Map<String, Any>>()

                getConnection().use { conn ->
                    val sql = if (typeId != null) {
                        "SELECT id, model_name, type_id, base_rate_per_acre, rating, total_reviews, village, taluk, district, latitude, longitude FROM equipment WHERE status = 'active' AND type_id = ?"
                    } else {
                        "SELECT id, model_name, type_id, base_rate_per_acre, rating, total_reviews, village, taluk, district, latitude, longitude FROM equipment WHERE status = 'active'"
                    }

                    val stmt = conn.prepareStatement(sql)
                    if (typeId != null) stmt.setInt(1, typeId)
                    val rs = stmt.executeQuery()

                    while (rs.next()) {
                        val eqLat = rs.getDouble("latitude")
                        val eqLon = rs.getDouble("longitude")
                        val dist = haversine(farmerLat, farmerLon, eqLat, eqLon)

                        if (dist <= maxDist) {
                            val rate = rs.getDouble("base_rate_per_acre")
                            val rating = rs.getDouble("rating")

                            // Composite Smart Recommendation Scoring:
                            // 35% Distance proximity, 35% Farmer Rating, 20% Price competitiveness, 10% Popularity boost
                            val normDist = max(0.0, 1.0 - (dist / maxDist))
                            val normRating = rating / 5.0
                            val normPrice = max(0.0, 1.0 - (rate / 800.0))
                            val normPop = min(1.0, rs.getInt("total_reviews") / 30.0)

                            val score = roundTwo((normDist * 0.35 + normRating * 0.35 + normPrice * 0.20 + normPop * 0.10) * 100.0)

                            recommendations.add(
                                mapOf(
                                    "equipmentId" to rs.getInt("id"),
                                    "modelName" to rs.getString("model_name"),
                                    "typeId" to rs.getInt("type_id"),
                                    "ratePerAcre" to rate,
                                    "rating" to rating,
                                    "reviewsCount" to rs.getInt("total_reviews"),
                                    "village" to rs.getString("village"),
                                    "taluk" to rs.getString("taluk"),
                                    "district" to rs.getString("district"),
                                    "distanceKm" to roundTwo(dist),
                                    "recommendationScore" to score
                                )
                            )
                        }
                    }
                }

                // Sort descending by recommendation score
                recommendations.sortByDescending { (it["recommendationScore"] as Double) }

                // Assign badges
                val topTen = recommendations.take(15).mapIndexed { idx, item ->
                    val badges = mutableListOf<String>()
                    if (idx == 0) badges.add("TOP_RECOMMENDED")
                    if ((item["distanceKm"] as Double) <= 8.0) badges.add("NEAREST")
                    if ((item["rating"] as Double) >= 4.9) badges.add("BEST_RATED")
                    if ((item["ratePerAcre"] as Double) <= 300.0) badges.add("CHEAPEST")

                    val mapWithBadge = item.toMutableMap()
                    mapWithBadge["badges"] = badges
                    mapWithBadge
                }

                val jsonBuilder = StringBuilder("""{"success":true,"count":${topTen.size},"data":[""")
                topTen.forEachIndexed { i, m ->
                    if (i > 0) jsonBuilder.append(",")
                    jsonBuilder.append("""{
                        "equipmentId": ${m["equipmentId"]},
                        "modelName": "${m["modelName"]}",
                        "typeId": ${m["typeId"]},
                        "ratePerAcre": ${m["ratePerAcre"]},
                        "rating": ${m["rating"]},
                        "reviewsCount": ${m["reviewsCount"]},
                        "village": "${m["village"]}",
                        "taluk": "${m["taluk"]}",
                        "district": "${m["district"]}",
                        "distanceKm": ${m["distanceKm"]},
                        "recommendationScore": ${m["recommendationScore"]},
                        "badges": [${(m["badges"] as List<*>).joinToString(",") { "\"$it\"" }}]
                    }""")
                }
                jsonBuilder.append("]}")

                sendJsonResponse(exchange, 200, jsonBuilder.toString())
            } catch (e: Exception) {
                sendJsonResponse(exchange, 500, """{"success":false,"error":"${e.message}"}""")
            }
        }
    }

    // --- Helpers ---

    private fun haversine(lat1: Double, lon1: Double, lat2: Double, lon2: Double): Double {
        val r = 6371.0 // Earth radius in km
        val dLat = Math.toRadians(lat2 - lat1)
        val dLon = Math.toRadians(lon2 - lon1)
        val a = sin(dLat / 2).pow(2) + cos(Math.toRadians(lat1)) * cos(Math.toRadians(lat2)) * sin(dLon / 2).pow(2)
        val c = 2 * atan2(sqrt(a), sqrt(1 - a))
        return r * c
    }

    private fun roundTwo(value: Double): Double {
        return (round(value * 100.0)) / 100.0
    }

    private fun sendJsonResponse(exchange: HttpExchange, statusCode: Int, body: String) {
        val bytes = body.toByteArray(StandardCharsets.UTF_8)
        exchange.responseHeaders.set("Content-Type", "application/json; charset=utf-8")
        exchange.responseHeaders.set("Access-Control-Allow-Origin", "*")
        exchange.responseHeaders.set("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        exchange.responseHeaders.set("Access-Control-Allow-Headers", "Content-Type, Authorization")
        exchange.sendResponseHeaders(statusCode, bytes.size.toLong())
        exchange.responseBody.use { os -> os.write(bytes) }
    }

    private fun sendCors(exchange: HttpExchange) {
        exchange.responseHeaders.set("Access-Control-Allow-Origin", "*")
        exchange.responseHeaders.set("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        exchange.responseHeaders.set("Access-Control-Allow-Headers", "Content-Type, Authorization")
        exchange.sendResponseHeaders(200, -1)
    }

    private fun extractJsonString(json: String, key: String): String? {
        val regex = Regex("\"$key\"\\s*:\\s*\"([^\"]*)\"")
        return regex.find(json)?.groupValues?.get(1)
    }

    private fun extractJsonDouble(json: String, key: String): Double? {
        val regex = Regex("\"$key\"\\s*:\\s*([0-9]+\\.?[0-9]*)")
        return regex.find(json)?.groupValues?.get(1)?.toDoubleOrNull()
    }

    private fun extractJsonInt(json: String, key: String): Int? {
        val regex = Regex("\"$key\"\\s*:\\s*([0-9]+)")
        return regex.find(json)?.groupValues?.get(1)?.toIntOrNull()
    }

    private fun extractJsonBoolean(json: String, key: String): Boolean? {
        val regex = Regex("\"$key\"\\s*:\\s*(true|false)")
        return regex.find(json)?.groupValues?.get(1)?.toBoolean()
    }
}
