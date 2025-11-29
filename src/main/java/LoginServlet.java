import javax.servlet.annotation.WebServlet;
import javax.servlet.http.*;
import com.google.gson.*;
import java.io.*;
import java.sql.*;

@WebServlet("/login")
public class LoginServlet extends HttpServlet {
    
	protected void doPost(HttpServletRequest request, HttpServletResponse response) 
	        throws IOException {
	    response.setContentType("application/json");
	    PrintWriter out = response.getWriter();
	    
	    BufferedReader reader = request.getReader();
	    JsonObject jsonRequest = JsonParser.parseReader(reader).getAsJsonObject();
	    
	    // CHANGE: Get username instead of email
	    String username = jsonRequest.get("username").getAsString();
	    String password = jsonRequest.get("password").getAsString();
	    
	    Connection conn = null;
	    PreparedStatement ps = null;
	    ResultSet rs = null;
	    
	    try {
	        conn = JDBCConnector.getConnection();
	        // CHANGE: Query by username instead of email
	        String sql = "SELECT user_id, username FROM users WHERE username = ? AND password = ?";
	        ps = conn.prepareStatement(sql);
	        // CHANGE: Set username parameter instead of email
	        ps.setString(1, username);
	        ps.setString(2, password);
	        
	        rs = ps.executeQuery();
	        
	        JsonObject jsonResponse = new JsonObject();
	        if (rs.next()) {
	            jsonResponse.addProperty("success", true);
	            jsonResponse.addProperty("userId", rs.getInt("user_id"));
	            jsonResponse.addProperty("username", rs.getString("username"));
	        } else {
	            jsonResponse.addProperty("success", false);
	            // CHANGE: Update error message
	            jsonResponse.addProperty("message", "Invalid username or password");
	        }
	        
	        out.print(jsonResponse.toString());
	        
	    } catch (SQLException e) {
	        e.printStackTrace();
	        JsonObject error = new JsonObject();
	        error.addProperty("success", false);
	        error.addProperty("message", "Database error");
	        out.print(error.toString());
	    } finally {
	        JDBCConnector.closeConnection(conn, ps, rs);
	    }
	}

}
