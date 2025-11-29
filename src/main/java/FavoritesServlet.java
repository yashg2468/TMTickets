import javax.servlet.annotation.WebServlet;
import javax.servlet.http.*;
import com.google.gson.*;
import java.io.*;
import java.sql.*;

@WebServlet("/favorites")
public class FavoritesServlet extends HttpServlet {
    
    // GET: Retrieve user's favorites
    protected void doGet(HttpServletRequest request, HttpServletResponse response) 
            throws IOException {
        response.setContentType("application/json");
        PrintWriter out = response.getWriter();
        
        String username = request.getParameter("username");
        
        Connection conn = null;
        PreparedStatement ps = null;
        ResultSet rs = null;
        
        try {
            conn = JDBCConnector.getConnection();
            
            String sql = "SELECT f.event_id, f.event_name, f.event_date, f.venue, f.image_url " +
                        "FROM favorites f JOIN users u ON f.user_id = u.user_id WHERE u.username = ?";
            ps = conn.prepareStatement(sql);
            ps.setString(1, username);
            
            rs = ps.executeQuery();
            
            JsonArray favorites = new JsonArray();
            while (rs.next()) {
                JsonObject favorite = new JsonObject();
                favorite.addProperty("eventId", rs.getString("event_id"));
                favorite.addProperty("eventName", rs.getString("event_name"));
                favorite.addProperty("eventDate", rs.getString("event_date"));
                favorite.addProperty("venue", rs.getString("venue"));
                favorite.addProperty("imageUrl", rs.getString("image_url"));
                favorites.add(favorite);
            }
            
            out.print(favorites.toString());
            
        } catch (SQLException e) {
            e.printStackTrace();
            out.print("[]");
        } finally {
            JDBCConnector.closeConnection(conn, ps, rs);
        }
    }
    
    // POST: Add or remove favorite
    protected void doPost(HttpServletRequest request, HttpServletResponse response) 
            throws IOException {
        response.setContentType("application/json");
        PrintWriter out = response.getWriter();
        
        BufferedReader reader = request.getReader();
        JsonObject jsonRequest = JsonParser.parseReader(reader).getAsJsonObject();
        
        String username = jsonRequest.get("username").getAsString();
        String eventId = jsonRequest.get("eventId").getAsString();
        String action = jsonRequest.get("action").getAsString();
        
        Connection conn = null;
        PreparedStatement ps = null;
        ResultSet rs = null;
        
        try {
            conn = JDBCConnector.getConnection();
            
            // Get user ID
            String userSql = "SELECT user_id FROM users WHERE username = ?";
            ps = conn.prepareStatement(userSql);
            ps.setString(1, username);
            rs = ps.executeQuery();
            
            if (!rs.next()) {
                JsonObject error = new JsonObject();
                error.addProperty("success", false);
                out.print(error.toString());
                return;
            }
            
            int userId = rs.getInt("user_id");
            rs.close();
            ps.close();
            
            if ("add".equals(action)) {
                String eventName = jsonRequest.get("eventName").getAsString();
                String eventDate = jsonRequest.get("eventDate").getAsString();
                String venue = jsonRequest.get("venue").getAsString();
                String imageUrl = jsonRequest.get("imageUrl").getAsString();
                
                String insertSql = "INSERT IGNORE INTO favorites (user_id, event_id, event_name, event_date, venue, image_url) " +
                                  "VALUES (?, ?, ?, ?, ?, ?)";
                ps = conn.prepareStatement(insertSql);
                ps.setInt(1, userId);
                ps.setString(2, eventId);
                ps.setString(3, eventName);
                ps.setString(4, eventDate);
                ps.setString(5, venue);
                ps.setString(6, imageUrl);
                ps.executeUpdate();
                
            } else if ("remove".equals(action)) {
                String deleteSql = "DELETE FROM favorites WHERE user_id = ? AND event_id = ?";
                ps = conn.prepareStatement(deleteSql);
                ps.setInt(1, userId);
                ps.setString(2, eventId);
                ps.executeUpdate();
            }
            
            JsonObject jsonResponse = new JsonObject();
            jsonResponse.addProperty("success", true);
            out.print(jsonResponse.toString());
            
        } catch (SQLException e) {
            e.printStackTrace();
            JsonObject error = new JsonObject();
            error.addProperty("success", false);
            out.print(error.toString());
        } finally {
            JDBCConnector.closeConnection(conn, ps, rs);
        }
    }
}