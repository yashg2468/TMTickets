import javax.servlet.annotation.WebServlet;
import javax.servlet.http.*;
import com.google.gson.*;
import java.io.*;
import java.sql.*;

@WebServlet("/trade")
public class TradeServlet extends HttpServlet {
    
    protected void doPost(HttpServletRequest request, HttpServletResponse response) 
            throws IOException {
        response.setContentType("application/json");
        PrintWriter out = response.getWriter();
        
        BufferedReader reader = request.getReader();
        JsonObject jsonRequest = JsonParser.parseReader(reader).getAsJsonObject();
        
        String username = jsonRequest.get("username").getAsString();
        String eventId = jsonRequest.get("eventId").getAsString();
        String eventName = jsonRequest.get("eventName").getAsString();
        String action = jsonRequest.get("action").getAsString();
        int quantity = jsonRequest.get("quantity").getAsInt();
        double price = jsonRequest.get("price").getAsDouble();
        
        Connection conn = null;
        PreparedStatement ps = null;
        ResultSet rs = null;
        
        try {
            conn = JDBCConnector.getConnection();
            conn.setAutoCommit(false);
            
            // Get user ID and cash balance
            String userSql = "SELECT user_id, cash_balance FROM users WHERE username = ?";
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
            double cashBalance = rs.getDouble("cash_balance");
            rs.close();
            ps.close();
            
            JsonObject jsonResponse = new JsonObject();
            
            if ("buy".equals(action)) {
                double totalCost = price * quantity;
                
                if (cashBalance < totalCost) {
                    jsonResponse.addProperty("success", false);
                    conn.rollback();
                } else {
                    // Update cash balance
                    String updateCashSql = "UPDATE users SET cash_balance = cash_balance - ? WHERE user_id = ?";
                    ps = conn.prepareStatement(updateCashSql);
                    ps.setDouble(1, totalCost);
                    ps.setInt(2, userId);
                    ps.executeUpdate();
                    ps.close();
                    
                    // Update portfolio
                    String checkPortfolioSql = "SELECT quantity, total_cost FROM portfolio WHERE user_id = ? AND event_id = ?";
                    ps = conn.prepareStatement(checkPortfolioSql);
                    ps.setInt(1, userId);
                    ps.setString(2, eventId);
                    rs = ps.executeQuery();
                    
                    if (rs.next()) {
                        int currentQty = rs.getInt("quantity");
                        double currentCost = rs.getDouble("total_cost");
                        rs.close();
                        ps.close();
                        
                        String updateSql = "UPDATE portfolio SET quantity = ?, total_cost = ? WHERE user_id = ? AND event_id = ?";
                        ps = conn.prepareStatement(updateSql);
                        ps.setInt(1, currentQty + quantity);
                        ps.setDouble(2, currentCost + totalCost);
                        ps.setInt(3, userId);
                        ps.setString(4, eventId);
                        ps.executeUpdate();
                    } else {
                        rs.close();
                        ps.close();
                        
                        String insertSql = "INSERT INTO portfolio (user_id, event_id, event_name, quantity, total_cost) VALUES (?, ?, ?, ?, ?)";
                        ps = conn.prepareStatement(insertSql);
                        ps.setInt(1, userId);
                        ps.setString(2, eventId);
                        ps.setString(3, eventName);
                        ps.setInt(4, quantity);
                        ps.setDouble(5, totalCost);
                        ps.executeUpdate();
                    }
                    
                    conn.commit();
                    jsonResponse.addProperty("success", true);
                }
                
            } else if ("sell".equals(action)) {
                // Check portfolio
                String checkPortfolioSql = "SELECT quantity, total_cost FROM portfolio WHERE user_id = ? AND event_id = ?";
                ps = conn.prepareStatement(checkPortfolioSql);
                ps.setInt(1, userId);
                ps.setString(2, eventId);
                rs = ps.executeQuery();
                
                if (!rs.next() || rs.getInt("quantity") < quantity) {
                    jsonResponse.addProperty("success", false);
                    conn.rollback();
                } else {
                    int currentQty = rs.getInt("quantity");
                    double currentCost = rs.getDouble("total_cost");
                    double avgCost = currentCost / currentQty;
                    double costToRemove = avgCost * quantity;
                    double proceeds = price * quantity;
                    
                    rs.close();
                    ps.close();
                    
                    // Update cash balance
                    String updateCashSql = "UPDATE users SET cash_balance = cash_balance + ? WHERE user_id = ?";
                    ps = conn.prepareStatement(updateCashSql);
                    ps.setDouble(1, proceeds);
                    ps.setInt(2, userId);
                    ps.executeUpdate();
                    ps.close();
                    
                    // Update portfolio
                    String updateSql = "UPDATE portfolio SET quantity = ?, total_cost = ? WHERE user_id = ? AND event_id = ?";
                    ps = conn.prepareStatement(updateSql);
                    ps.setInt(1, currentQty - quantity);
                    ps.setDouble(2, currentCost - costToRemove);
                    ps.setInt(3, userId);
                    ps.setString(4, eventId);
                    ps.executeUpdate();
                    
                    conn.commit();
                    jsonResponse.addProperty("success", true);
                }
            }
            
            out.print(jsonResponse.toString());
            
        } catch (SQLException e) {
            e.printStackTrace();
            try {
                if (conn != null) conn.rollback();
            } catch (SQLException ex) {
                ex.printStackTrace();
            }
            JsonObject error = new JsonObject();
            error.addProperty("success", false);
            out.print(error.toString());
        } finally {
            try {
                if (conn != null) conn.setAutoCommit(true);
            } catch (SQLException e) {
                e.printStackTrace();
            }
            JDBCConnector.closeConnection(conn, ps, rs);
        }
    }
}
