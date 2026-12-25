public class CinemexTicket extends MovieTicket {
    private static int totalTickets = 0;
    public String genre;
    public String ticketId;
    public boolean paid = false;

    // Seat type na dile Regular
    public CinemexTicket(String movie, String showtime, String genre, String date) {
        this(movie, showtime, genre, date, "Regular");
    }

    public CinemexTicket(String movie, String showtime, String genre, String date, String seatType) {
        super(movie, date, showtime, 0);
        this.genre = genre;
        this.seat = seatType;
        totalTickets++;
        ticketId = movie + "-" + seatType.charAt(0) + "-" + totalTickets;
    }

    public static int getTotalTickets() {
        return totalTickets;
    }

    // Price calculate kora
    public void calculateTicketPrice() {
        double amount = 0;
        for (int i = 0; i < seatTypes.length; i++) {
            if (seatTypes[i].equals(seat)) {
                amount = seatPrices[i];
            }
        }
        String[] time = showtime.split(":");
        int minutes = Integer.parseInt(time[0]) * 60 + Integer.parseInt(time[1]);
        // 6:00 PM theke 11:00 PM night show
        if (minutes >= 18 * 60 && minutes <= 23 * 60) {
            amount = amount + (amount * nightShowCharge) / 100;
        }
        setPrice(amount);
        System.out.println("Ticket price is calculated successfully.");
    }

    public String confirmPayment() {
        if (paid) {
            return "Ticket price is already paid!";
        }
        paid = true;
        return "Payment Successful.";
    }

    public String toString() {
        String status = "Not Paid";
        if (paid) {
            status = "Paid";
        }
        return "Ticket ID: " + ticketId
                + "\n" + super.toString()
                + "\nGenre: " + genre
                + "\nSeat Type: " + seat
                + "\nPrice(tk): " + getPrice()
                + "\nStatus: " + status;
    }
}
