import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { PutCommand } from '@aws-sdk/lib-dynamodb';
import { v4 as uuidv4 } from 'uuid';
import { dynamo } from '../lib/dynamo';
import { ok, badRequest, internalServerError } from '../lib/response';

export const handler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
    try {
        console.log("Evento stockAlert recibido:", event);

        if (!event.body) {
            return badRequest("El cuerpo (body) es requerido");
        }

        let body;
        try {
            body = typeof event.body === 'string' ? JSON.parse(event.body) : event.body;
        } catch (e) {
            return badRequest("El cuerpo (body) debe ser un JSON valido");
        }

        const { productId, productName, sellerId } = body;

        if (!productId || !productName || !sellerId) {
            return badRequest("Los campos productId, productName y sellerId son requeridos");
        }

        const tableName = process.env.NOTIFICATIONS_TABLE || 'taller-notifications-local-history';
        const notificationId = uuidv4();
        const message = `¡Alerta de Inventario! Tu producto "${productName}" (ID: ${productId}) se ha agotado por completo.`;

        const notification = {
            notificationId,
            userId: sellerId, // Notificamos al vendedor del producto
            productId,
            type: 'STOCK_ALERT',
            message,
            createdAt: new Date().toISOString()
        };

        await dynamo.send(new PutCommand({
            TableName: tableName,
            Item: notification
        }));

        console.log(`[ALERTA DE STOCK] Para el vendedor ${sellerId}: ${message}`);

        return ok({
            success: true,
            message: "Alerta de stock agotado enviada y registrada con éxito",
            notification
        });

    } catch (error: any) {
        console.error("Error en stockAlert:", error);
        return internalServerError(error.message || "Error interno al enviar la alerta de stock");
    }
};
